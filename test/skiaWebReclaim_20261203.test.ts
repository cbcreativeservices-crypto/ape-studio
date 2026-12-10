/**
 * THE WEB PREVIEW'S DRAWING MEMORY (owner 2026-12-03, Compression lab: "threshold adjustments do not move and adjust
 * animation in display. Check that all visuals are linked to their controls").
 *
 * Every control was linked. The picture had frozen: on web, Skia draws through CanvasKit (WebAssembly), where a path
 * or a paint is memory the page must free by hand. The labs build fresh paths every frame and react-native-skia
 * swaps a fresh paint into its pooled paints for every drawing; nothing freed either. Measured on the Compression
 * display: about 10 KB a frame, so after roughly 50 minutes CanvasKit ran out of memory ("Aborted()" every frame),
 * the drawing stopped and only the text labels still followed the controls.
 *
 * src/lib/skiaWebReclaim.ts frees each one when the browser drops its wrapper (a FinalizationRegistry), and a
 * swapped-out paint at once. Web only: index.ts installs it in its web branch, after CanvasKit has loaded.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

/** A CanvasKit object: counts its deletes, throws on a second one (as embind does). */
class Ref {
  deleted = 0;
  delete() {
    if (this.deleted) throw new Error('already deleted');
    this.deleted++;
  }
  isDeleted() {
    return this.deleted > 0;
  }
  copy() {
    return new Ref();
  }
}
/** react-native-skia's web wrappers, as far as the reclaim needs them. Fresh classes for every test: the reclaim
 *  patches a wrapper class once (as it does in the app, where it is installed once). */
const fakes = () => {
  class FakePath {
    __typename__ = 'Path';
    ref: Ref;
    constructor(ref = new Ref()) {
      this.ref = ref;
    }
    copy() {
      return new FakePath();
    }
  }
  class FakePaint {
    __typename__ = 'Paint';
    ref: Ref;
    constructor(ref = new Ref()) {
      this.ref = ref;
    }
    copy() {
      return new FakePaint(this.ref.copy());
    }
    /** JsiSkPaint.assign: swaps the ref for a copy and drops the old one. */
    assign(other: { ref: Ref }) {
      this.ref = other.ref.copy();
    }
  }
  class FakePathFactory {
    Make() {
      return new FakePath();
    }
    MakeFromSVGString(_s: string) {
      return new FakePath();
    }
    /** A maker that can fail returns null. */
    MakeFromOp() {
      return null;
    }
  }
  /** JsiSkPathBuilder: owns a CanvasKit PathBuilder; build()/detach() hand out a NEW path owning another one. */
  class FakeBuilder {
    __typename__ = 'PathBuilder';
    ref: Ref;
    constructor(ref = new Ref()) {
      this.ref = ref;
    }
    lineTo() {
      return this;
    }
    build() {
      return new FakePath();
    }
    detach() {
      return new FakePath();
    }
  }
  class FakeBuilderFactory {
    Make() {
      return new FakeBuilder();
    }
  }
  return { FakePath, FakePaint, FakePathFactory, FakeBuilder, FakeBuilderFactory };
};
/** A registry the test can "collect" by hand: it never holds its targets strongly in a real engine; here the test
 *  says which wrapper the garbage collector dropped. */
class FakeRegistry {
  static last: FakeRegistry;
  entries: { target: object; held: Ref; token?: object }[] = [];
  cleanup: (held: Ref) => void;
  constructor(cleanup: (held: Ref) => void) {
    this.cleanup = cleanup;
    FakeRegistry.last = this;
  }
  register(target: object, held: Ref, token?: object) {
    this.entries.push({ target, held, token });
  }
  unregister(token: object) {
    this.entries = this.entries.filter((e) => e.token !== token);
  }
  collect(target: object) {
    const mine = this.entries.filter((e) => e.target === target);
    this.entries = this.entries.filter((e) => e.target !== target);
    for (const e of mine) this.cleanup(e.held);
  }
}
const fresh = async () => {
  const { installSkiaWebReclaim, releaseSkiaRef } = await import('../src/lib/skiaWebReclaim.ts');
  const { FakePath, FakePaint, FakePathFactory, FakeBuilder, FakeBuilderFactory } = fakes();
  const skia = { Path: new FakePathFactory(), PathBuilder: new FakeBuilderFactory(), Paint: () => new FakePaint() };
  const ok = installSkiaWebReclaim(skia, FakeRegistry as never);
  return { skia, ok, reg: FakeRegistry.last, installSkiaWebReclaim, releaseSkiaRef, FakePath, FakeBuilder };
};

describe('1b. path builders (Skia.PathBuilder.Make() … .build(), 2026-12-09): the builder and every built path give their memory back', () => {
  it('the builder is watched, and so is every path build() / detach() hands out', async () => {
    const { skia, reg, FakePath, FakeBuilder } = await fresh();
    const b = skia.PathBuilder.Make();
    assert.ok(b instanceof FakeBuilder, 'the maker still returns its builder');
    b.lineTo();
    const p = b.build();
    const q = b.detach();
    assert.ok(p instanceof FakePath && q instanceof FakePath, 'build() and detach() still return paths');
    assert.equal(b.ref.deleted + p.ref.deleted + q.ref.deleted, 0, 'nothing is freed while the page holds it');
    reg.collect(b);
    assert.equal(b.ref.deleted, 1);
    assert.equal(p.ref.deleted, 0, 'the built path outlives its builder');
    reg.collect(p);
    reg.collect(q);
    assert.equal(p.ref.deleted, 1);
    assert.equal(q.ref.deleted, 1);
  });
});

describe('1. a path nobody holds any more gives its CanvasKit memory back', () => {
  it('every path the factory makes is watched, and freed once when its wrapper is collected', async () => {
    const { skia, ok, reg, FakePath } = await fresh();
    assert.equal(ok, true);
    const a = skia.Path.Make();
    const b = skia.Path.MakeFromSVGString('M0 0');
    assert.ok(a instanceof FakePath && b instanceof FakePath, 'the makers still return their paths');
    assert.equal(a.ref.deleted + b.ref.deleted, 0, 'nothing is freed while the page holds it');
    reg.collect(a);
    assert.equal(a.ref.deleted, 1);
    assert.equal(b.ref.deleted, 0, 'only the dropped one');
    reg.collect(b);
    assert.equal(b.ref.deleted, 1);
  });
  it('a path the app freed itself is left alone (no second delete)', async () => {
    const { skia, reg } = await fresh();
    const a = skia.Path.Make();
    a.ref.delete();
    assert.doesNotThrow(() => reg.collect(a));
    assert.equal(a.ref.deleted, 1);
  });
  it('a copy of a path is watched too; a maker that returns null stays null', async () => {
    const { skia, reg } = await fresh();
    const c = skia.Path.Make().copy();
    reg.collect(c);
    assert.equal(c.ref.deleted, 1);
    assert.equal(skia.Path.MakeFromOp(), null);
  });
  it('the held value is the CanvasKit object, never the wrapper (a wrapper held by the registry could never be collected)', async () => {
    const { skia, reg } = await fresh();
    const a = skia.Path.Make();
    const e = reg.entries.find((x) => x.target === a)!;
    assert.equal(e.held, a.ref);
    assert.notEqual(e.held as unknown, a);
  });
});

describe('2. paints: the 42-a-frame leak', () => {
  it('Skia.Paint() and paint.copy() are watched', async () => {
    const { skia, reg } = await fresh();
    const p = skia.Paint();
    const q = p.copy();
    reg.collect(p);
    reg.collect(q);
    assert.equal(p.ref.deleted, 1);
    assert.equal(q.ref.deleted, 1);
  });
  it('paint.assign() frees the swapped-out CanvasKit paint at once and watches the new one', async () => {
    const { skia, reg } = await fresh();
    const pooled = skia.Paint();
    const src = skia.Paint();
    const refs: Ref[] = [pooled.ref];
    // a pooled paint lives across frames and is assigned for every drawing
    for (let frame = 0; frame < 50; frame++) {
      pooled.assign(src);
      refs.push(pooled.ref);
    }
    const live = refs.pop()!;
    assert.ok(refs.every((r) => r.deleted === 1), 'every swapped-out paint was freed, once');
    assert.equal(live.deleted, 0, 'the one in use is alive');
    // one registration for the long-lived wrapper, however many frames it has lived
    assert.equal(reg.entries.filter((e) => e.target === pooled).length, 1);
    reg.collect(pooled);
    assert.equal(live.deleted, 1, 'and it is freed when the pooled paint itself is dropped');
  });
});

describe('3. safe to call anywhere', () => {
  it('installs once; does nothing without Skia, without a registry, or on an object with no makers', async () => {
    const { skia, installSkiaWebReclaim, releaseSkiaRef } = await fresh();
    assert.equal(installSkiaWebReclaim(skia, FakeRegistry as never), false, 'installs once');
    assert.equal(installSkiaWebReclaim(undefined, FakeRegistry as never), false, 'no Skia (native never calls it)');
    assert.equal(installSkiaWebReclaim({}, FakeRegistry as never), false, 'nothing to watch');
    assert.equal(releaseSkiaRef(undefined), false);
    assert.equal(releaseSkiaRef({}), false);
    // a delete that throws never escapes into the page
    assert.equal(releaseSkiaRef({ delete: () => { throw new Error('boom'); } }), false);
  });
  it('index.ts installs it in the web branch only, after CanvasKit has loaded and before the app is imported', () => {
    const idx = read('index.ts');
    const web = idx.slice(idx.indexOf("if (Platform.OS === 'web')"), idx.indexOf('} else {'));
    assert.match(web, /const \{ installSkiaWebReclaim \} = await import\('\.\/src\/lib\/skiaWebReclaim'\);\s*const \{ Skia \} = await import\('@shopify\/react-native-skia'\);\s*installSkiaWebReclaim\(Skia\);/);
    assert.ok(web.indexOf('installSkiaWebReclaim(Skia)') > web.indexOf('await LoadSkiaWeb('), 'after the load');
    assert.ok(web.indexOf('installSkiaWebReclaim(Skia)') < web.indexOf("await import('./App')"), 'before the app');
    assert.doesNotMatch(idx.slice(idx.indexOf('} else {')), /skiaWebReclaim/, 'native is untouched');
  });
  it('the facts it rests on, in react-native-skia’s web layer: a path owns one PathBuilder, and assign() swaps the paint’s ref', () => {
    const lib = 'node_modules/@shopify/react-native-skia/src/skia/web/';
    assert.match(read(`${lib}JsiSkPathFactory.ts`), /Make\(\) \{\s*return new JsiSkPath\(this\.CanvasKit, new this\.CanvasKit\.PathBuilder\(\)\);/);
    assert.match(read(`${lib}JsiSkPaint.ts`), /assign\(paint: JsiSkPaint\) \{\s*this\.ref = paint\.ref\.copy\(\);\s*\}/);
    assert.match(read(`${lib}JsiSkPaint.ts`), /copy\(\) \{\s*return new JsiSkPaint\(this\.CanvasKit, this\.ref\.copy\(\)\);/);
    assert.match(read(`${lib}Host.ts`), /this\.ref\.delete\(\);/);
    // 2026-12-09: a builder owns a PathBuilder, and build() hands out a new path owning another one.
    assert.match(read(`${lib}JsiSkPathBuilderFactory.ts`), /Make\(\) \{\s*return new JsiSkPathBuilder\(\s*this\.CanvasKit,\s*new this\.CanvasKit\.PathBuilder\(\)/);
    assert.match(read(`${lib}JsiSkPathBuilder.ts`), /build\(\): SkPath \{\s*const path = this\.ref\.snapshot\(\);\s*const builder = new this\.CanvasKit\.PathBuilder\(path\);\s*path\.delete\(\);\s*return new JsiSkPath\(this\.CanvasKit, builder\);/);
  });
});
