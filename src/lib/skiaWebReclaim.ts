/**
 * WEB ONLY — give back the drawing memory of paths and paints nobody holds
 * any more.
 *
 * ⛔ Owner 2026-12-03 (Compression lab, web preview): "threshold adjustments
 * do not move and adjust animation in display". Every control was linked; the
 * drawing itself had died. On web, react-native-skia draws through CanvasKit
 * (WebAssembly), where a path or a paint is memory the page must free by hand
 * (`ref.delete()`). Two things made fresh ones every frame and never freed
 * them:
 *   - the labs build their paths per frame (`Skia.Path.Make()` inside a
 *     derived value: the house idiom, and free on the phones, where the native
 *     engine frees a path when JavaScript drops it): about 5 a frame on the
 *     Compression display;
 *   - react-native-skia itself gives a pooled paint a fresh CanvasKit copy
 *     for every drawing it replays (`paint.assign()` swaps the wrapper's
 *     `ref` and drops the old one): about 42 a frame there.
 * Measured on the Compression display: about 10 KB a frame, about 0.6 MB a
 * second at 60 frames a second. After roughly 50 minutes CanvasKit ran out of
 * memory ("Aborted()" on every frame) and the picture froze while the labels
 * kept changing. A long review always got there.
 *
 * The fix: every path and paint handed out is registered with a
 * FinalizationRegistry. When the browser's garbage collector drops the
 * JavaScript wrapper (nothing can draw it any more), its CanvasKit memory is
 * freed too. One the app already freed itself is left alone. CanvasKit frees
 * its other per-frame objects (pictures, shaders, path effects, mask filters)
 * this way by itself; paths and paints are the ones it leaves to the page.
 * Native never gets here (index.ts calls this in the web branch only).
 *
 * Pure (takes the Skia object and, for the test, a registry class), so it is
 * unit-tested with fakes.
 */
type Deletable = { delete?: () => void; isDeleted?: () => boolean };
type Wrapper = { ref?: Deletable | null };
type Maker = (...args: unknown[]) => unknown;
type SkiaLike = {
  Path?: Record<string, unknown>;
  PathBuilder?: Record<string, unknown>;
  Paint?: Maker;
  __apeReclaim?: boolean;
};
type RegistryLike = {
  register: (target: object, held: Deletable, token?: object) => void;
  unregister?: (token: object) => void;
};
type RegistryCtor = new (cleanup: (held: Deletable) => void) => RegistryLike;

/** Free one CanvasKit object unless its owner already did. Never throws. */
export function releaseSkiaRef(ref: Deletable | null | undefined): boolean {
  try {
    if (!ref || typeof ref.delete !== 'function') return false;
    if (typeof ref.isDeleted === 'function' && ref.isDeleted()) return false;
    ref.delete();
    return true;
  } catch {
    return false;
  }
}

export function installSkiaWebReclaim(skia: unknown, Registry?: RegistryCtor): boolean {
  const api = skia as SkiaLike | null | undefined;
  const Ctor = Registry ?? ((globalThis as { FinalizationRegistry?: RegistryCtor }).FinalizationRegistry as RegistryCtor | undefined);
  if (!api || typeof api !== 'object' || typeof Ctor !== 'function' || api.__apeReclaim) return false;
  const registry = new Ctor((held) => {
    releaseSkiaRef(held);
  });
  /** Register a wrapper that owns a CanvasKit object (its `ref`). The held
   *  value is the `ref`, never the wrapper, or it could not be collected. */
  const track = (out: unknown): unknown => {
    const w = out as Wrapper | null;
    if (w && typeof w === 'object' && w.ref && typeof w.ref === 'object' && typeof w.ref.delete === 'function') {
      registry.register(w, w.ref, w);
    }
    return out;
  };
  /** `assign()` swaps a wrapper's `ref` for a fresh copy and drops the old
   *  one (react-native-skia's pooled paints, every drawing, every frame): free
   *  the old one now and watch the new one instead. */
  const trackSwaps = (proto: Record<string, unknown>): void => {
    if (typeof proto.assign !== 'function' || proto.__apeSwapTracked) return;
    const assign = proto.assign as (this: Wrapper, ...args: unknown[]) => unknown;
    proto.assign = function (this: Wrapper, ...args: unknown[]) {
      const old = this.ref;
      const out = assign.apply(this, args);
      if (this.ref !== old) {
        releaseSkiaRef(old);
        registry.unregister?.(this);
        track(this);
      }
      return out;
    };
    proto.__apeSwapTracked = true;
  };
  /** `copy()` on a wrapper's class hands out a new owner too. */
  const trackCopies = (sample: unknown): void => {
    const proto = sample && typeof sample === 'object' ? (Object.getPrototypeOf(sample) as Record<string, unknown> | null) : null;
    if (!proto || proto === Object.prototype) return;
    trackSwaps(proto);
    if (typeof proto.copy !== 'function' || proto.__apeCopyTracked) return;
    const copy = proto.copy as (this: unknown, ...args: unknown[]) => unknown;
    proto.copy = function (this: unknown, ...args: unknown[]) {
      return track(copy.apply(this, args));
    };
    proto.__apeCopyTracked = true;
  };
  let did = false;

  // PATHS: every maker on the factory (Make, MakeFromSVGString, Rect, …).
  const factory = api.Path;
  if (factory && typeof factory === 'object') {
    const names = new Set<string>(Object.keys(factory));
    const proto = Object.getPrototypeOf(factory) as object | null;
    if (proto && proto !== Object.prototype) for (const n of Object.getOwnPropertyNames(proto)) names.add(n);
    names.delete('constructor');
    const make = typeof factory.Make === 'function' ? (factory.Make as Maker) : null;
    for (const name of names) {
      const fn = factory[name];
      if (typeof fn !== 'function') continue;
      const orig = fn as Maker;
      factory[name] = (...args: unknown[]) => track(orig.apply(factory, args));
    }
    if (make) {
      try {
        const sample = make.apply(factory, []) as Wrapper;
        trackCopies(sample);
        releaseSkiaRef(sample?.ref);
      } catch {
        // no sample path: copies stay untracked, the makers are still covered
      }
    }
    did = true;
  }

  // PATH BUILDERS (2026-12-09, [MD:D91]): the labs now build their paths with
  // `Skia.PathBuilder.Make() … .build()` (react-native-skia 2.6 deprecates the
  // mutating SkPath methods). A builder owns a CanvasKit PathBuilder, and every
  // `build()` / `detach()` hands out a new path that owns another one: both are
  // watched, exactly as the paths above.
  const builders = api.PathBuilder;
  if (builders && typeof builders === 'object') {
    const names = new Set<string>(Object.keys(builders));
    const proto = Object.getPrototypeOf(builders) as object | null;
    if (proto && proto !== Object.prototype) for (const n of Object.getOwnPropertyNames(proto)) names.add(n);
    names.delete('constructor');
    const make = typeof builders.Make === 'function' ? (builders.Make as Maker) : null;
    for (const name of names) {
      const fn = builders[name];
      if (typeof fn !== 'function') continue;
      const orig = fn as Maker;
      builders[name] = (...args: unknown[]) => track(orig.apply(builders, args));
    }
    if (make) {
      try {
        const sample = make.apply(builders, []) as Wrapper;
        const bproto = sample && typeof sample === 'object' ? (Object.getPrototypeOf(sample) as Record<string, unknown> | null) : null;
        if (bproto && bproto !== Object.prototype && !bproto.__apeBuildTracked) {
          for (const m of ['build', 'detach']) {
            if (typeof bproto[m] !== 'function') continue;
            const orig = bproto[m] as (this: unknown, ...args: unknown[]) => unknown;
            bproto[m] = function (this: unknown, ...args: unknown[]) {
              return track(orig.apply(this, args));
            };
          }
          bproto.__apeBuildTracked = true;
        }
        releaseSkiaRef(sample?.ref);
      } catch {
        // no sample builder: the makers are still covered
      }
    }
    did = true;
  }

  // PAINTS: Skia.Paint(), every paint.copy() and every paint.assign().
  if (typeof api.Paint === 'function') {
    const paint = api.Paint;
    api.Paint = (...args: unknown[]) => track(paint.apply(api, args));
    try {
      const sample = paint.apply(api, []) as Wrapper;
      trackCopies(sample);
      releaseSkiaRef(sample?.ref);
    } catch {
      // no sample paint: Skia.Paint() is still covered
    }
    did = true;
  }

  if (did) api.__apeReclaim = true;
  return did;
}
