/**
 * Tube Reference registry — the 40 owner-produced tube spec cards
 * (spec of record: docs/APE_TUBE_REFERENCE_SPEC_2026_08_09.md).
 *
 * TWO PAGES PER TUBE (owner 2026-08-17): the corrected card set gives every
 * tube TWO full-screen pages (`<stem>-p1.png` and `<stem>-p2.png`) instead of
 * one. The registry stores the shared `stem`; the viewer requests each page.
 *
 * DATA PRINCIPLE: this registry stores ONLY what browse/search need — name,
 * alternates, family, base, role, stem. The electrical specs (heater V, max
 * plate, dissipation, gain, PIV…) live IN THE CARD IMAGE ONLY, which is the
 * single source of truth — never re-key them into code (calc source-of-truth
 * standard applies).
 *
 * The 10 tubes added 2026-08-17 (31–40) and the #28 rename had their browse
 * metadata (family/base/role/alternates) filled from standard references and
 * OWNER-APPROVED 2026-08-17. Nothing electrical is keyed — that lives in the card.
 *
 * Images are served from the public Supabase Storage bucket `tube-diagrams`
 * (2160×3840 PNG, ~0.9–1.1 MB each) — NOT bundled (~80 MB total now). Native
 * image caching (Fresco / NSURLCache) keeps repeat views fast.
 */
import { SUPABASE_URL } from '../../../lib/env';
import { supabase } from '../../../lib/supabase';
import { safeSessionResult } from '../../../lib/getSessionSafe';
import { isRealAccount } from '../../../features/commercial/realAccount';
import { registerLocalStoreReset } from '../../../features/storage/localStoreRegistry';

export type TubeFamily = 'preamp' | 'power' | 'dht' | 'rectifier';

export type TubeRef = {
  /** URL-safe route id (lowercased short name). */
  id: string;
  /** 1..40 — display and card order (matches the file number). */
  num: number;
  /** Primary short name as printed on the card, e.g. '12AX7'. */
  short: string;
  /** Full header line, e.g. '12AX7 / ECC83'. */
  name: string;
  /** Searchable alternates (equivalents, CV/military numbers). */
  alt: string[];
  family: TubeFamily;
  /** Base/socket, e.g. 'Noval (9-pin)'. */
  base: string;
  /** Role subtitle, e.g. 'Dual high-gain triode — preamp'. */
  role: string;
  /** Shared filename stem in the bucket, e.g. '01-12AX7' — the viewer appends
   *  `-p1.png` / `-p2.png` for the two pages. */
  stem: string;
  /** Card pages for THIS tube (default TUBE_PAGES = 2). Generic single/double-
   *  page support; every current reference tube has 2. */
  pages?: 1 | 2;
};

/** Card pages for a tube (default TUBE_PAGES). */
export const pageCountOf = (ref: TubeRef): 1 | 2 => ref.pages ?? TUBE_PAGES;

/** Every tube has exactly two card pages (owner 2026-08-17). */
export const TUBE_PAGES = 2 as const;

export const TUBE_FAMILY_META: { key: TubeFamily; title: string; note: string }[] = [
  { key: 'preamp', title: 'PREAMP & SMALL-SIGNAL TRIODES', note: 'Voltage gain at the front of the chain. Mu (µ) is how much the tube can amplify.' },
  { key: 'power', title: 'POWER PENTODES & BEAM TETRODES', note: 'Current into the output transformer.' },
  { key: 'dht', title: 'DIRECTLY-HEATED TRIODES', note: 'The filament is also the cathode. These tubes are known for single-ended amps, where one tube handles the whole wave.' },
  { key: 'rectifier', title: 'RECTIFIERS', note: 'These tubes turn AC into DC for the high-voltage (B+) supply. The type affects how far the voltage sags under load and how the amp warms up.' },
];

const t = (
  num: number,
  short: string,
  name: string,
  alt: string[],
  family: TubeFamily,
  base: string,
  role: string,
  stem: string,
): TubeRef => ({ id: short.toLowerCase(), num, short, name, alt, family, base, role, stem });

/** In card-number order (`num` and `stem` name the card images). */
const TUBE_REFS_BY_NUM: TubeRef[] = [
  // ── Preamp / small-signal triodes (01–09) ─────────────────────────────────
  t(1, '12AX7', '12AX7 / ECC83', ['ECC83', '7025'], 'preamp', 'Noval (9-pin)', 'Dual high-gain triode — signal preamplification', '01-12AX7'),
  t(2, '12AY7', '12AY7', ['6072'], 'preamp', 'Noval (9-pin)', 'Dual medium-mu triode — low-noise preamp', '02-12AY7'),
  t(3, '12AT7', '12AT7 / ECC81', ['ECC81'], 'preamp', 'Noval (9-pin)', 'Dual triode — preamp & phase inverter', '03-12AT7'),
  t(4, '5751', '5751', ['12AX7 family'], 'preamp', 'Noval (9-pin)', 'Dual triode — lower-gain 12AX7 substitute (µ 70)', '04-5751'),
  t(5, '12BH7', '12BH7', ['12BH7A'], 'preamp', 'Noval (9-pin)', 'Dual medium-mu triode — driver stage', '05-12BH7'),
  t(6, '6CG7', '6CG7 / 6FQ7', ['6FQ7'], 'preamp', 'Noval (9-pin)', 'Dual triode — driver (like a 6SN7, on a Noval base)', '06-6CG7'),
  t(7, '5687', '5687', ['7044'], 'preamp', 'Noval (9-pin)', 'Dual triode — high-current driver', '07-5687'),
  t(8, '6SN7', '6SN7', ['6SN7GTB', 'CV181'], 'preamp', 'Octal (8-pin)', 'Dual medium-mu triode — driver', '08-6SN7'),
  t(9, '6SL7', '6SL7', ['6SL7GT'], 'preamp', 'Octal (8-pin)', 'Dual high-mu triode — preamp', '09-6SL7'),
  // ── Power pentodes & beam tetrodes (10–19) ────────────────────────────────
  t(10, 'EL84', 'EL84 / 6BQ5', ['6BQ5'], 'power', 'Noval (9-pin)', 'Power pentode — audio output', '10-EL84'),
  t(11, 'EL34', 'EL34 / 6CA7', ['6CA7'], 'power', 'Octal (8-pin)', 'Power pentode — audio output', '11-EL34'),
  t(12, 'KT77', 'KT77', ['EL34 upgrade'], 'power', 'Octal (8-pin)', 'Kinkless tetrode — audio output', '12-KT77'),
  t(13, '6L6GC', '6L6GC', ['5881', '7581'], 'power', 'Octal (8-pin)', 'Beam power tetrode — audio output', '13-6L6GC'),
  t(14, '6V6GT', '6V6GT', ['6V6'], 'power', 'Octal (8-pin)', 'Beam power tetrode — audio output', '14-6V6GT'),
  t(15, 'KT66', 'KT66', ['6L6 family'], 'power', 'Octal (8-pin)', 'Beam tetrode — audio output', '15-KT66'),
  t(16, 'KT88', 'KT88', ['CV5220'], 'power', 'Octal (8-pin)', 'Beam power tetrode — audio output', '16-KT88'),
  t(17, '6550', '6550', ['6550A'], 'power', 'Octal (8-pin)', 'Beam power tetrode — audio output', '17-6550'),
  t(18, 'KT120', 'KT120', [], 'power', 'Octal (8-pin)', 'Beam power tetrode — audio output', '18-KT120'),
  t(19, 'KT150', 'KT150', [], 'power', 'Octal (8-pin)', 'Beam power tetrode — audio output', '19-KT150'),
  // ── Directly-heated triodes (20–23) ───────────────────────────────────────
  t(20, '300B', '300B', ['WE300B'], 'dht', 'UX4 (4-pin)', 'Directly-heated triode — single-ended power', '20-300B'),
  t(21, '2A3', '2A3', [], 'dht', 'UX4 (4-pin)', 'Directly-heated triode — single-ended power', '21-2A3'),
  t(22, '845', '845', [], 'dht', 'Jumbo bayonet (4-pin)', 'Directly-heated transmitting triode — single-ended power', '22-845'),
  t(23, '211', '211', ['VT-4C'], 'dht', 'Jumbo bayonet (4-pin)', 'Directly-heated transmitting triode — single-ended power', '23-211'),
  // ── Rectifiers (24–30) ────────────────────────────────────────────────────
  t(24, '5AR4', '5AR4 / GZ34', ['GZ34', 'CV1377'], 'rectifier', 'Octal (8-pin)', 'Full-wave rectifier — B+ power supply', '24-5AR4'),
  t(25, 'GZ37', 'GZ37', ['CV378'], 'rectifier', 'Octal (8-pin)', 'Full-wave rectifier — B+ power supply', '25-GZ37'),
  t(26, '5U4GB', '5U4GB', ['5U4G'], 'rectifier', 'Octal (8-pin)', 'Full-wave rectifier — B+ power supply', '26-5U4GB'),
  t(27, '5Y3GT', '5Y3GT', ['5Y3'], 'rectifier', 'Octal (8-pin)', 'Full-wave rectifier — B+ power supply', '27-5Y3GT'),
  // #28 renamed 5R4GY → 5R4 to match the corrected card set (owner 2026-08-17).
  t(28, '5R4', '5R4', ['5R4GY', '5R4GB'], 'rectifier', 'Octal (8-pin)', 'Full-wave rectifier — B+ power supply', '28-5R4'),
  t(29, 'EZ81', 'EZ81 / 6CA4', ['6CA4'], 'rectifier', 'Noval (9-pin)', 'Full-wave rectifier — B+ power supply', '29-EZ81'),
  t(30, 'EZ80', 'EZ80 / 6V4', ['6V4'], 'rectifier', 'Noval (9-pin)', 'Full-wave rectifier — B+ power supply', '30-EZ80'),

  // ── NEW 2026-08-17 (31–40) — browse metadata owner-approved 2026-08-17 ─────
  // Power pentodes & beam tetrodes
  t(31, '6CA7', '6CA7', ['EL34'], 'power', 'Octal (8-pin)', 'Power pentode / beam — audio output (EL34 family)', '31-6CA7'),
  t(32, '7189', '7189', ['7189A', 'EL84 family'], 'power', 'Noval (9-pin)', 'Power pentode — rugged EL84 (audio output)', '32-7189'),
  t(33, '5881', '5881', ['6L6WGB', '6L6 family'], 'power', 'Octal (8-pin)', 'Beam power tetrode — audio output', '33-5881'),
  t(34, '7581A', '7581A', ['7581', '6L6GC'], 'power', 'Octal (8-pin)', 'Beam power tetrode — heavy-duty 6L6GC (audio output)', '34-7581A'),
  t(35, '7408', '7408', ['6V6GT', '6V6'], 'power', 'Octal (8-pin)', 'Beam power tetrode — industrial 6V6 (audio output)', '35-7408'),
  // Directly-heated triodes
  t(36, '2A3-40', '2A3-40', ['2A3'], 'dht', 'UX4 (4-pin)', 'Directly-heated triode — high-power 2A3 variant (single-ended power)', '36-2A3-40'),
  t(37, '845W', '845W', ['845'], 'dht', 'Jumbo bayonet (4-pin)', 'Directly-heated transmitting triode — rugged 845 (single-ended power)', '37-845W'),
  // Preamp / small-signal triodes
  t(38, '6FQ7', '6FQ7 / 6CG7', ['6CG7'], 'preamp', 'Noval (9-pin)', 'Dual triode — driver (6CG7 equivalent)', '38-6FQ7'),
  t(39, '7044', '7044', ['5687 family'], 'preamp', 'Noval (9-pin)', 'Dual triode — high-current / long-life driver', '39-7044'),
  t(40, '7119', '7119 / E182CC', ['E182CC'], 'preamp', 'Noval (9-pin)', 'Dual triode — high-current, low-impedance driver', '40-7119'),
];

/** The order the Tube Reference page shows: grouped by family
 *  (TUBE_FAMILY_META), card-number order inside a group. The card screen swipes
 *  in this same order, and both print the POSITION (tubeListNum), never the
 *  card number (beginner audit 2026-11-14: rows read "01-09 then 38-40"). */
export const TUBE_REFS: TubeRef[] = TUBE_FAMILY_META.flatMap((f) => TUBE_REFS_BY_NUM.filter((r) => r.family === f.key));

/** 1-based position in the Tube Reference list (what the row and card print). */
export function tubeListNum(r: TubeRef): number {
  return TUBE_REFS.indexOf(r) + 1;
}

export function getTubeRef(id: string): TubeRef | undefined {
  return TUBE_REFS.find((r) => r.id === id);
}

// Card pages are served through Supabase image transformations (Pro plan): a
// resized WebP is ~4–5× smaller than the source PNG (~882 KB → ~190 KB) and is
// CDN-cached, so cards load far faster with NO re-upload (owner 2026-08-17).
// - width 2048 ≈ the 2160-px source, so pinch-zoom stays legible.
// - format=webp forces WebP even when the client sends no `Accept: image/webp`
//   (React Native's Image often doesn't), else it would fall back to PNG.
// Source of truth is still the uploaded 2160×3840 PNG; this only changes delivery.
const TUBE_CARD_WIDTH = 2048;
const TUBE_CARD_QUALITY = 75;

/** Optimized public URL for one card page (bucket `tube-diagrams`, public read).
 *  `page` is 1 or 2; the underlying file is `<stem>-p<page>.png`.
 *
 *  DEPRECATED for display (owner 2026-08-19): the tube cards are paid content
 *  and are now served through the entitlement-gated `tube-image` Edge Function
 *  via `fetchTubePageUri` below. Kept only as a reference to the legacy path;
 *  do not use for rendering. Once every client uses the gated path, the
 *  `tube-diagrams` bucket is flipped to private and this URL stops resolving. */
export function tubePageUrl(stem: string, page: 1 | 2): string {
  const file = `${stem}-p${page}.png`;
  return `${SUPABASE_URL}/storage/v1/render/image/public/tube-diagrams/${file}?width=${TUBE_CARD_WIDTH}&quality=${TUBE_CARD_QUALITY}&format=webp`;
}

/**
 * Secured card-page URL (owner 2026-08-19). Calls the `tube-image` Edge
 * Function, which verifies the caller's session + active academy entitlement
 * server-side and returns a short-lived (120 s) signed URL for the requested
 * page. Returns null when not entitled, not signed in, or unreachable — the
 * viewer then shows its load-failure state. supabase.functions.invoke attaches
 * the current session's access token automatically.
 */
export async function fetchTubePageUri(stem: string, page: 1 | 2): Promise<string | null> {
  const r = await fetchTubePageCached(stem, page);
  return r.url;
}

/** Reasoned fetch (fix 2026-08-31): a signed-out/lapsed caller used to get the
 *  same null as a network drop, so the card said "check your connection" for a
 *  failure RETRY could never fix. */
export async function fetchTubePage(
  stem: string,
  page: 1 | 2,
): Promise<{ url: string | null; reason: 'ok' | 'auth' | 'network' | 'missing' }> {
  // A STALLED or failed session read is not "no Academy sign-in" (final round
  // D, 2026-10-03): the card told a signed-in member to sign in. It is a
  // connection problem, and RETRY is the right advice.
  const { result: got, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'lab/tubeRefs');
  if (timedOut) return { url: null, reason: 'network' };
  const sess = got.data;
  // An anonymous device key would pass a bare session check and then collect a
  // 4xx from the member-gated function; short-circuit it as what it is.
  if (!isRealAccount(sess?.session)) return { url: null, reason: 'auth' };
  try {
    const { data, error } = await supabase.functions.invoke('tube-image', {
      body: { stem, page },
    });
    if (error) {
      // ── ONLY 401/403 MEAN "NOT A MEMBER" (narrowed 2026-09-18) ────────────
      //
      // This treated EVERY 4xx as an auth failure, so a paying member hit by a
      // 404 (that stem has no page 2), a 429 (rate limit) or a 400 (a bad
      // request we sent) was told their Academy sign-in was the problem and
      // asked to sign in again — which would not have helped, and which tells
      // a customer they are not a member when they are.
      //
      // tube-image returns 403 for a non-member and 401 with no session. Those
      // two are the auth answer. Everything else is not about who they are.
      const status = (error as { context?: { status?: number } }).context?.status;
      if (status === 401 || status === 403) return { url: null, reason: 'auth' };
      // A genuinely absent asset is not a connection problem either, and
      // "check your connection" sends them to retry something that will never
      // succeed.
      if (status === 404) return { url: null, reason: 'missing' };
      return { url: null, reason: 'network' };
    }
    const url = (data as { url?: string } | null)?.url;
    return url ? { url, reason: 'ok' } : { url: null, reason: 'network' };
  } catch {
    return { url: null, reason: 'network' };
  }
}

// ── Signed-URL memo (perf hunt 2026-10-03) ────────────────────────────────
// Every page turn used to pay a session read + an Edge Function round trip,
// and the neighbour warm-up fetched a DIFFERENT signed URL from the one the
// viewer later asked for — so the image cache (keyed by URL) never hit and the
// prefetch was wasted. Now a good answer is remembered for 90 s (the signed
// URL lives 120 s) and concurrent asks share one request, so the warm-up and
// the viewer resolve to the SAME URL and the swipe lands on a warm image.
// Only 'ok' answers are remembered; a failure is never cached. RETRY passes
// `fresh` and always asks the server again.
const TUBE_URL_TTL_MS = 90_000;
type TubePageResult = Awaited<ReturnType<typeof fetchTubePage>>;
const tubeUrlMemo = new Map<string, { url: string; at: number }>();
const tubeUrlInflight = new Map<string, Promise<TubePageResult>>();
/** Bumped by every account wipe: a fetch that lands after it is not memoised. */
let tubeUrlGen = 0;

/** The account wipe (perf decisions 2026-10-04): a signed URL is a member's
 *  pass to a members-only asset — it must not outlive the sign-out that ended
 *  the membership on this device, even for its 90 s. Registered with the wipe
 *  registry the house way. */
registerLocalStoreReset(() => {
  tubeUrlGen++;
  tubeUrlMemo.clear();
  tubeUrlInflight.clear();
});

export function fetchTubePageCached(
  stem: string,
  page: 1 | 2,
  opts?: { fresh?: boolean },
): Promise<TubePageResult> {
  const key = `${stem}-p${page}`;
  if (!opts?.fresh) {
    const hit = tubeUrlMemo.get(key);
    if (hit && Date.now() - hit.at < TUBE_URL_TTL_MS) return Promise.resolve({ url: hit.url, reason: 'ok' });
    const pending = tubeUrlInflight.get(key);
    if (pending) return pending;
  }
  const gen = tubeUrlGen;
  const p = fetchTubePage(stem, page)
    .then((r) => {
      if (gen !== tubeUrlGen) return r;
      if (r.url) tubeUrlMemo.set(key, { url: r.url, at: Date.now() });
      else tubeUrlMemo.delete(key);
      return r;
    })
    .finally(() => {
      if (tubeUrlInflight.get(key) === p) tubeUrlInflight.delete(key);
    });
  tubeUrlInflight.set(key, p);
  return p;
}

/** Case-insensitive search over short name, header name, alternates, base and
 *  role — "ecc83", "gz34", "cv5220", "octal", "rectifier" all hit. */
export function searchTubes(query: string): TubeRef[] {
  const q = query.trim().toLowerCase();
  if (!q) return TUBE_REFS;
  return TUBE_REFS.filter((r) =>
    [r.short, r.name, r.base, r.role, ...r.alt].some((s) => s.toLowerCase().includes(q)),
  );
}

/** The card native aspect ratio (2160×3840) — the viewer sizes around this. */
export const TUBE_CARD_ASPECT = 2160 / 3840;
