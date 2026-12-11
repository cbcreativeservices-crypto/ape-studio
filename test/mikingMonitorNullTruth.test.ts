/**
 * Miking Labs — the monitor (wedge, side-fill, PA) words agree with what the
 * lab's own "aim the rejection" screen computes (text review 2026-12-10,
 * reports 06–12: notes written from the rule "a cardioid's null is behind it"
 * said the opposite of the screen, e.g. "no supercardioid's null reaches it"
 * beside IN NULL, or "Yes — its back can face the wedge" where no AIM gets it
 * there).
 *
 * The screen's rule, read from the pages themselves:
 *   • the source is the monitor's point {x, y − lift, z} (hand drums: on the
 *     floor of the setup), θ = arrivalAngle(pose, source);
 *   • REJECTION reads IN NULL when nearNull(pattern, θ, 15) — within ±15° of
 *     the pattern's null (cardioid 180°, supercardioid ≈ 125°, hyper ≈ 110°);
 *   • AIM moves the mic in whole degrees, one axis at a time, about the page's
 *     own start: PContext ±azMax/±elMax about the zone's start, the hand-built
 *     pages ±60°/±35° about their ctx.pose, the hand drums ±45° about the
 *     model's aim home and −80…+10° of tilt, the amp pages ±45°/±30°; a mic
 *     that starts steeper than 60° only tilts. useRig starts the mic just
 *     clear of a part (nearestClear); an aim that would put the mic inside a
 *     part does not count.
 *
 * For every lesson with `live.wedges` this sweeps that whole grid per monitor
 * and pattern, then checks the words:
 *   (a) a note that says no cardioid's / no supercardioid's / no null reaches
 *       the monitor is true for every page that shows it;
 *   (b) a note that says a pattern's null can face it, or that it sits where a
 *       cardioid rejects most, is true on at least one page that shows it;
 *   (c) a `predictions.context` whose first option says YES — the mic's back
 *       can face the wedge, or a pattern's null can reach it — is true there.
 * A sentence that describes a hypothetical place ("it would sit…") is not a
 * claim about the monitor and is skipped.
 *
 * PENDING lists claims the screen contradicts that no review finding fixes
 * yet (owner's call). It may only SHRINK: an entry that has become true fails
 * the test until it is removed.
 */
import './_mikingTsxLoader.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const M = join(ROOT, 'src/screens/lab/miking');
const load = (p: string): Promise<any> => import(pathToFileURL(p).href);

// The page factories receive the page's spec (its ctx pose, mic, monitor):
// record each spec as the lesson's art module builds its pages.
registerHooks({
  load(url, context, next) {
    const r = next(url, context) as { source?: unknown };
    if (/shared[\\/]hand[\\/]handPages\.tsx$/.test(url)) r.source = String(r.source).replace('export function makeHandPages(spec, Sound) {', 'export function makeHandPages(spec, Sound) { (globalThis.__ctxSpecs ??= []).push({ kind: "hand", spec });');
    if (/shared[\\/]electric[\\/]ampPages\.tsx$/.test(url)) r.source = String(r.source).replace('export function makeAmpPages(spec) {', 'export function makeAmpPages(spec) { (globalThis.__ctxSpecs ??= []).push({ kind: "amp", spec });');
    return r as never;
  },
});
const G = globalThis as { __ctxSpecs?: { kind: 'hand' | 'amp'; spec: any }[] };

const { arrivalAngle, nearNull } = await load(join(M, 'engine/physics/polar.ts'));
const { copyOf } = await load(join(M, 'engine/model/copy.ts'));
const { checkAssembly, compileScene, nearestClear } = await load(join(M, 'engine/geometry/collision.ts'));
const { micBodyOf } = await load(join(M, 'engine/model/validate.ts'));
const { micType } = await load(join(M, 'data/micTypes.ts'));
const { boundsOf } = await load(join(M, 'engine/scene/useRig.ts'));
const { GRILLE_X } = await load(join(M, 'lessons/shared/speakers/speakerModel.ts'));

// The handPages / ampPages patch must still find its line.
const handSrc = readFileSync(join(M, 'lessons/shared/hand/handPages.tsx'), 'utf8').replace(/\r\n/g, '\n');
const ampSrc = readFileSync(join(M, 'lessons/shared/electric/ampPages.tsx'), 'utf8').replace(/\r\n/g, '\n');

type Pattern = 'cardioid' | 'supercardioid' | 'hypercardioid' | 'figure8';
const CSH: Pattern[] = ['cardioid', 'supercardioid', 'hypercardioid'];
const NULL_TOL = 15;

/** One "aim the rejection" page: where the mic starts and every aim AIM allows. */
type Page = { kind: string; base: any; azs: number[]; els: number[]; scene: any; body: any; src: (w: any) => any; patterns: Pattern[]; target: string };

const range = (c: number, lim: number) => Array.from({ length: 2 * lim + 1 }, (_, i) => c - lim + i);
const span = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

function clearStart(lesson: any, variant: string | undefined, pose: any, typeId: string) {
  const v = variant ?? lesson.model.defaultVariant;
  const scene = compileScene(lesson.model, v);
  const body = micBodyOf(micType(typeId));
  return { scene, body, pose: nearestClear(scene, pose, body, boundsOf(lesson, v)) ?? pose };
}

const loaderSrc = readFileSync(join(M, 'data/lessonArtLoader.ts'), 'utf8').replace(/\r\n/g, '\n');
function artModules(id: string): string[] {
  const line = loaderSrc.split('\n').find((l) => l.trimStart().startsWith(`"${id}": `));
  return line ? [...line.matchAll(/require\('\.\.\/([^']+)'\)/g)].map((m) => m[1]) : [];
}
async function loadArt(rel: string) {
  for (const ext of ['', '.tsx', '.ts']) {
    const f = join(M, rel) + ext;
    if (ext === '' ? /\.tsx?$/.test(f) && existsSync(f) : existsSync(f)) return load(f);
  }
  throw new Error(`no module ${rel}`);
}

async function pagesOf(lesson: any): Promise<Page[]> {
  const mods = artModules(lesson.id);
  G.__ctxSpecs = [];
  for (const m of mods) await loadArt(m);
  const specs = G.__ctxSpecs ?? [];
  const std = (w: any) => ({ x: w.p.x, y: w.p.y - w.lift, z: w.p.z });
  const hand = specs.filter((s) => s.kind === 'hand');
  if (hand.length) {
    // The hand-built pages (free reed, metal, ensembles, tonbak, tabla …): ±60° / ±35° about ctx.pose.
    return hand.map(({ spec }) => {
      const C = spec.ctx;
      const s = clearStart(lesson, undefined, C.pose, C.mic);
      const tiltOnly = Math.abs(s.pose.el) >= 60;
      return { kind: 'hand', base: s.pose, azs: tiltOnly ? [s.pose.az] : [s.pose.az, ...range(C.pose.az, 60)], els: [s.pose.el, ...range(C.pose.el, 35)], scene: s.scene, body: s.body, src: std, patterns: CSH, target: C.creditWedge };
    });
  }
  const amp = specs.find((s) => s.kind === 'amp');
  if (amp) {
    const close = lesson.zones.find((z: any) => z.id === amp.spec.placeZone);
    const pose = amp.spec.contextPose ?? { p: { x: GRILLE_X.mm + 70, y: close.start.p.y, z: -45 }, az: 25, el: 0 };
    const s = clearStart(lesson, undefined, pose, amp.spec.micDefault);
    return [{ kind: 'amp', base: s.pose, azs: [s.pose.az, ...range(0, 45)], els: [s.pose.el, ...range(0, 30)], scene: s.scene, body: s.body, src: std, patterns: CSH, target: lesson.live.wedges[0].id }];
  }
  if (mods.some((m) => /shared\/handdrums\//.test(m))) {
    const s = clearStart(lesson, undefined, lesson.hand.context.pose, 'hdDynCard');
    const az0 = lesson.model.aimHome?.az ?? 0;
    const floorY = s.scene.yFloor;
    return [{ kind: 'handdrum', base: s.pose, azs: [s.pose.az, ...range(az0, 45)], els: [s.pose.el, ...span(-80, 10)], scene: s.scene, body: s.body, src: (w: any) => ({ x: w.p.x, y: floorY - w.lift, z: w.p.z }), patterns: CSH, target: lesson.live.wedges[0].id }];
  }
  if (mods.some((m) => /lessons\/spk\/pages/.test(m))) {
    // SpkContext: the 1x12 cabinet, the mic angled in from one side.
    const base = { p: { x: GRILLE_X.mm + 70, y: 0, z: -45 }, az: 25, el: 0 };
    return [{ kind: 'spk', base, azs: [25, ...range(0, 45)], els: range(0, 30), scene: null, body: null, src: std, patterns: CSH, target: 'guitarWedge' }];
  }
  const X = copyOf(lesson).context;
  if (!X?.patterns?.length) return [];
  const z = lesson.zones.find((q: any) => q.id === X.zone) ?? lesson.zones[0];
  const s = clearStart(lesson, X.variant, z.start, X.typeId);
  const tiltOnly = Math.abs(s.pose.el) >= 60;
  return [{ kind: 'context', base: s.pose, azs: tiltOnly ? [s.pose.az] : [s.pose.az, ...range(z.start.az, X.azMax)], els: [s.pose.el, ...range(z.start.el, X.elMax)], scene: s.scene, body: s.body, src: std, patterns: X.patterns.map((p: any) => p.id), target: X.target ?? lesson.live.wedges[0].id }];
}

/** θ for every aim on the page (cached per page and monitor), and which aims put the mic inside a part. */
const thetaCache = new Map<string, Float64Array>();
const blockedCache = new Map<Page, Map<number, boolean>>();
function thetas(page: Page, w: any, key: string): Float64Array {
  let t = thetaCache.get(key);
  if (!t) {
    const src = page.src(w);
    t = new Float64Array(page.azs.length * page.els.length);
    let i = 0;
    for (const az of page.azs) for (const el of page.els) t[i++] = arrivalAngle({ ...page.base, az, el }, src);
    thetaCache.set(key, t);
  }
  return t;
}
function blocked(page: Page, i: number): boolean {
  if (!page.scene) return false;
  let m = blockedCache.get(page);
  if (!m) blockedCache.set(page, (m = new Map()));
  let b = m.get(i);
  if (b === undefined) {
    const az = page.azs[Math.floor(i / page.els.length)];
    const el = page.els[i % page.els.length];
    b = !!checkAssembly(page.scene, { ...page.base, az, el }, page.body);
    m.set(i, b);
  }
  return b;
}
/** Can AIM put this monitor IN NULL for this pattern on this page? */
function reaches(page: Page, w: any, p: Pattern, key: string): boolean {
  const t = thetas(page, w, key);
  for (let i = 0; i < t.length; i++) if (nearNull(p, t[i], NULL_TOL) && !blocked(page, i)) return true;
  return false;
}

/** What a monitor note says a null can or cannot do. 'page' = every pattern the page offers. */
type Claim = { says: 'none' | 'some'; patterns: Pattern[] | 'page'; quote: string };
const Q = '[’\']';
function claimsOf(note: string): Claim[] {
  const out: Claim[] = [];
  // Hypothetical places ("Behind the player it would sit…") are not claims about this monitor.
  for (const sentence of note.split(/(?<=[.!?])\s+/).filter((s) => !/\bwould\b/.test(s))) {
    const s = sentence.toLowerCase();
    const add = (says: Claim['says'], patterns: Claim['patterns'], re: RegExp) => {
      const m = s.match(re);
      if (m) out.push({ says, patterns, quote: m[0] });
    };
    add('none', ['cardioid', 'supercardioid'], new RegExp(`no cardioid${Q}s or supercardioid${Q}s null reaches`));
    add('none', ['cardioid'], new RegExp(`no cardioid(?:${Q}s)? null reaches|a cardioid${Q}s null (?:cannot|can${Q}t|does not|doesn${Q}t) reach`));
    add('none', ['cardioid', 'supercardioid'], /cardioid or supercardioid\b[^.]*?\bits null cannot reach/);
    add('none', 'page', /\bno (?:pattern )?null(?: of this pattern)? reaches/);
    add('some', ['supercardioid'], new RegExp(`a supercardioid${Q}s(?:, turned toward it,)? can\\b|but a supercardioid${Q}s can`));
    add('some', ['cardioid'], new RegExp(`where a cardioid rejects most|near a cardioid${Q}s rear null`));
    add('some', ['figure8'], new RegExp(`a figure-8${Q}s side null can`));
    add('some', 'page', new RegExp(`pattern${Q}s (?:null|rejection) can (?:face|help|reach|be aimed)|(?:a|an off-axis) null can help|rejection can be (?:tilted|turned|aimed) toward it|sits in its rejection|whose null points there|so its null points at it|where a pattern${Q}s rejection can (?:help|reach)`));
  }
  return out;
}

/** A first option that says YES — what it promises the screen will show. */
function predictionClaim(pred: any): Claim | null {
  const first = String(pred?.options?.[0] ?? '');
  if (!/^Yes\b/.test(first)) return null;
  const prompt = String(pred.prompt ?? '');
  if (/\bback\b/i.test(first) || new RegExp(`cardioid${Q}s null reach`).test(prompt)) return { says: 'some', patterns: ['cardioid'], quote: first };
  if (new RegExp(`pattern${Q}s null reach|rejection reach|rejection be turned`, 'i').test(prompt)) return { says: 'some', patterns: 'page', quote: first };
  return null;
}

/** Claims the screen contradicts that no review finding fixes yet: may only shrink. */
const PENDING: { lesson: string; item: string; why: string }[] = [
  { lesson: 'A03', item: 'monitor wedge', why: '"no null reaches it": a hypercardioid, turned, reaches it (≈ 101°, its null counts from ≈ 95°)' },
  { lesson: 'I10', item: 'monitor front', why: '"no pattern null reaches it": a hypercardioid, tilted, just reaches it (≈ 95°)' },
  { lesson: 'M09', item: 'monitor downstage', why: '"no null reaches it": a hypercardioid, turned, reaches it (up to ≈ 109°)' },
  { lesson: 'M10', item: 'monitor downstage', why: '"where no null reaches" (drums2-14 reworded it, still untrue): a hypercardioid reaches it (≈ 99°)' },
  { lesson: 'M12', item: 'monitor side', why: '"no cardioid’s or supercardioid’s null reaches it": both reach it (124° at the start, up to 179°); outer-14’s fix says a cardioid cannot, also untrue, so it was not applied' },
  { lesson: 'I05a', item: 'monitor fill', why: '"near a cardioid’s rear null": 71° at the start, 126° at most' },
  { lesson: 'I05a', item: 'prediction (downstage)', why: '"Yes — with a tilt of the mic" to "Can a cardioid’s null reach it?": 164° at most, the null counts from 165°' },
  { lesson: 'I11b', item: 'monitor keysWedge', why: '"where a cardioid rejects most": 138° at the start; the aims that reach 165° put the mic inside a part' },
  { lesson: 'E08', item: 'prediction (ag)', why: '"Yes — aim the mic’s back toward it": a cardioid’s null never reaches the wedge (a supercardioid’s does)' },
  { lesson: 'E10', item: 'prediction (mon)', why: '"Yes — turn the mic’s back toward it": a cardioid’s null never reaches the wedge (a supercardioid’s does)' },
  { lesson: 'E11', item: 'prediction (mon)', why: '"Yes — turn the mic’s back toward it": a cardioid’s null never reaches the monitor (a supercardioid’s does)' },
  { lesson: 'E12', item: 'prediction (mon)', why: '"Yes — turn the mic’s back toward it": only a hypercardioid’s null reaches the wedge' },
  { lesson: 'E13', item: 'prediction (mon)', why: '"Yes — turn the mic’s back toward it": a cardioid’s null never reaches the monitor (a supercardioid’s does)' },
  { lesson: 'E14', item: 'prediction (fill)', why: '"Yes — turn the mic’s back toward it": a cardioid’s null never reaches the side-fill (a supercardioid’s does)' },
  { lesson: 'E15', item: 'prediction (ub)', why: '"Yes — aim the mic’s back toward it": a cardioid’s null never reaches the wedge (a supercardioid’s does)' },
  { lesson: 'E16', item: 'prediction (mon)', why: '"Yes — turn the mic’s back toward it": a cardioid’s null never reaches the wedge (a supercardioid’s does)' },
];

type Row = { lesson: string; item: string; claim: Claim; ok: boolean; detail: string; span: [number, number][] };
const rows: Row[] = [];
const skipped: string[] = [];

/** The range of θ AIM gives this monitor on each page (verbose report only). */
function spans(lessonId: string, pages: Page[], w: any): [number, number][] {
  if (!process.env.MONITOR_TRUTH_VERBOSE) return [];
  return pages.map((pg, n) => {
    const t = thetas(pg, w, `${lessonId}/${n}/${w.id}`);
    let lo = 999;
    let hi = -1;
    for (let i = 0; i < t.length; i++) if (!blocked(pg, i)) (lo = Math.min(lo, t[i])), (hi = Math.max(hi, t[i]));
    return [lo, hi];
  });
}

function judge(lessonId: string, pages: Page[], w: any, c: Claim): { ok: boolean; detail: string; span: [number, number][] } {
  const per = pages.map((pg, n) => {
    const pats = c.patterns === 'page' ? pg.patterns : c.patterns;
    return { pg, hit: pats.filter((p) => reaches(pg, w, p, `${lessonId}/${n}/${w.id}`)) };
  });
  const detail = per.map(({ pg, hit }) => `${pg.kind}: ${hit.length ? `IN NULL reachable for ${hit.join(', ')}` : 'no null reachable'}`).join(' | ');
  // 'none' must hold on every page that shows the monitor; 'some' on at least one.
  const ok = c.says === 'none' ? per.every((x) => x.hit.length === 0) : per.some((x) => (c.patterns === 'page' ? x.hit.length > 0 : (c.patterns as Pattern[]).every((p) => x.hit.includes(p))));
  return { ok, detail, span: spans(lessonId, pages, w) };
}

const dirs = readdirSync(join(M, 'lessons')).filter((d) => existsSync(join(M, 'lessons', d, 'lesson.ts')));
for (const d of dirs) {
  const mod = await load(join(M, 'lessons', d, 'lesson.ts'));
  const lesson: any = Object.values(mod).find((v: any) => v && typeof v === 'object' && v.zones && v.live);
  if (!lesson?.live?.wedges?.length) continue;
  const pages = await pagesOf(lesson);
  const wedgeClaims = lesson.live.wedges.flatMap((w: any) => claimsOf(w.note).map((claim) => ({ w, claim })));
  const pred = predictionClaim(lesson.predictions?.context);
  if (!pages.length) {
    if (wedgeClaims.length || pred) skipped.push(`${lesson.id}: no aim-the-rejection page to check against`);
    continue;
  }
  for (const { w, claim } of wedgeClaims) rows.push({ lesson: lesson.id, item: `monitor ${w.id}`, claim, ...judge(lesson.id, pages, w, claim) });
  if (pred) {
    const w = lesson.live.wedges.find((q: any) => q.id === pages[0].target) ?? lesson.live.wedges[0];
    rows.push({ lesson: lesson.id, item: `prediction (${w.id})`, claim: pred, ...judge(lesson.id, pages, w, pred) });
  }
}

test('the page-spec hooks still find makeHandPages and makeAmpPages', () => {
  assert.match(handSrc, /export function makeHandPages\(spec: HandSpec, Sound:/);
  assert.match(ampSrc, /export function makeAmpPages\(spec: AmpPagesSpec\)/);
});

test('enough monitor notes and predictions are classified that the check means something', () => {
  const notes = rows.filter((r) => r.item.startsWith('monitor')).length;
  const preds = rows.filter((r) => r.item.startsWith('prediction')).length;
  console.log(`mikingMonitorNullTruth: ${notes} monitor-note claims and ${preds} predictions classified, ${rows.filter((r) => !r.ok).length} contradicted (${PENDING.length} pending)${skipped.length ? `; not checkable: ${skipped.join('; ')}` : ''}`);
  // MONITOR_TRUTH_VERBOSE=1: every row, with the range of θ AIM reaches (mic clear of every part).
  if (process.env.MONITOR_TRUTH_VERBOSE)
    for (const r of rows) {
      const ext = r.span.map(([lo, hi]) => `θ ${lo.toFixed(1)}–${hi.toFixed(1)}°`).join(' | ');
      console.log(`${r.ok ? 'ok ' : 'BAD'} ${r.lesson} ${r.item} — ${r.claim.says} ${Array.isArray(r.claim.patterns) ? r.claim.patterns.join('/') : 'any pattern'} «${r.claim.quote}» — ${r.detail} — ${ext}`);
    }
  assert.ok(notes >= 60, `only ${notes} monitor-note claims classified`);
  assert.ok(preds >= 15, `only ${preds} predictions classified`);
});

test('every monitor note and YES prediction agrees with the aim-the-rejection screen', () => {
  const pendingKey = new Set(PENDING.map((p) => `${p.lesson} ${p.item}`));
  const bad = rows.filter((r) => !r.ok && !pendingKey.has(`${r.lesson} ${r.item}`));
  assert.deepEqual(
    bad.map((r) => `${r.lesson} ${r.item}: says ${r.claim.says === 'none' ? 'NO' : 'a'} ${Array.isArray(r.claim.patterns) ? r.claim.patterns.join('/') : ''} null reaches it («${r.claim.quote}»), screen: ${r.detail}`),
    [],
  );
});

test('PENDING only shrinks: every entry is still contradicted by the screen', () => {
  for (const p of PENDING) {
    const r = rows.filter((x) => x.lesson === p.lesson && x.item === p.item);
    assert.ok(r.length, `${p.lesson} ${p.item}: no longer classified — remove it from PENDING`);
    assert.ok(r.some((x) => !x.ok), `${p.lesson} ${p.item}: now true — remove it from PENDING`);
  }
});
