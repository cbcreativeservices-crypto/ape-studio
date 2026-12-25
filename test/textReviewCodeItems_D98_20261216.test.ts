/**
 * Text review D98 (2026-12-10 reviewer, agreed by Comp B, owner: apply every
 * agreed item): the 31 code-shaped items and the follow-ons of five items
 * already applied by the coordinator. Logic is pinned by behavior; wording by
 * the source text (line endings normalised: Windows checkouts are CRLF).
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      const index = new URL(`${specifier}/index.ts`, context.parentURL);
      if (existsSync(fileURLToPath(index))) return { url: index.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');
const MA = 'src/screens/lab/mastering';
const MK = 'src/screens/lab/miking/lessons';

// ── Mastering ────────────────────────────────────────────────────────────────

describe('D98 Mastering (03-10 … 03-45)', async () => {
  const C = await import('../src/screens/lab/mastering/masteringContent.ts');
  const stages = read(`${MA}/stages.tsx`);
  it('03-10: the ANALOG COLOR readout is signed and says fuller / leaner, never warmer', () => {
    const m = read(`${MA}/modules/mod4Tools.tsx`);
    assert.ok(m.includes("case 'analog': return `${a > 0 ? '+' : a < 0 ? '−' : ''}${Math.abs(a * 3).toFixed(1)} dB ${a > 0 ? 'fuller' : a < 0 ? 'leaner' : 'flat'}`;"));
    // the EQ tilt keeps its own words
    assert.ok(m.includes("case 'eq': return `±${Math.abs(a * 3).toFixed(1)} dB ${a > 0 ? 'brighter' : a < 0 ? 'warmer' : 'flat'}`;"));
  });
  it('03-11: the ANALOG curve label prints both band gains and fuller / leaner; the EQ label stays a tilt', () => {
    assert.ok(stages.includes("{view === 'eq' ? `tilt ±${Math.abs(amount * 3).toFixed(1)} dB at the ends · ${amount > 0 ? 'brighter' : amount < 0 ? 'warmer' : 'flat'}` : `low ${fmtGain(lo)} · high ${fmtGain(hi)} · ${amount > 0 ? 'fuller' : amount < 0 ? 'leaner' : 'flat'}`}"));
    assert.doesNotMatch(stages, /'tilt' : 'color'/);
  });
  it('03-12: the STEREO oval stands upright under M (no 45° turn toward R)', () => {
    assert.doesNotMatch(stages, /rotate\(45/);
  });
  it('03-13: the MONITORS line warns "too loud for long sessions" above 83 dB SPL', () => {
    const expr = stages.match(/\{`listening level (\$\{Math\.round\(70 \+ amount \* 20\)\}) dB SPL \(C\) — \$\{(.+?)\}`\}/);
    assert.ok(expr, 'the listening-level line is where it was');
    // eslint-disable-next-line no-new-func
    const tail = new Function('amount', `return ${expr![2]};`) as (a: number) => string;
    assert.equal(tail(0), 'keep it moderate and repeatable'); // 70 dB
    assert.equal(tail(0.65), 'keep it moderate and repeatable'); // 83 dB
    assert.equal(tail(0.7), 'too loud for long sessions'); // 84 dB, HOT in Module 3
    assert.equal(tail(1), 'too loud for long sessions'); // 90 dB, UNSAFE in Module 3
  });
  it('03-14: the k5 card names the mono sum, not the client’s phones', () => {
    const k5 = C.TOOL_SCENARIOS.find((s: { id: string }) => s.id === 'k5')!;
    assert.equal(k5.prompt, 'Goal: find out what is lost when left and right are summed into one channel. The mix feels wide and exciting in the room.');
  });
  it('03-34: "Tide Table" is about 7 LU under "Night Signal", the quietest of the four', () => {
    const t = C.PROJECT_TRACKS.find((x: { title: string }) => x.title === 'Tide Table')!;
    assert.ok(t.issue.prompt.startsWith('"Tide Table" measures about 7 LU quieter than "Night Signal" and is the quietest of the four.'));
    const ns = C.PROJECT_TRACKS.find((x: { title: string }) => x.title === 'Night Signal')!;
    assert.equal(Math.round(ns.lufsEstimate - t.lufsEstimate), 7);
    for (const x of C.PROJECT_TRACKS) assert.ok(x.lufsEstimate >= t.lufsEstimate, x.title);
  });
  it('03-36: BUILD UP says the loudest song plays last and names it', () => {
    const s3 = C.PROJECT_SEQUENCES.find((s: { id: string }) => s.id === 's3')!;
    assert.ok(s3.why.startsWith('Loudest song last. Ends on "Night Signal": a strong finish'));
    assert.equal(s3.order[s3.order.length - 1], 'p1');
  });
  it('03-44 (applied earlier): CD-Text is explained and ISRC is asked once in CD preparation', () => {
    const cd = read(`${MA}/masteringContent.ts`).split('\n').find((l) => l.includes('The pressing plant'))!;
    assert.ok(cd.includes('Whether CD-Text is wanted (titles shown on the player’s display)'));
    assert.equal((cd.match(/ISRC/g) ?? []).length, 1);
  });
  it('03-45: Module 8 says the numbers are the approved v8, not the v7 inspected in Module 5', () => {
    const m = read(`${MA}/modules/mod8Project.tsx`);
    assert.ok(m.includes('the estimated integrated loudness and the true peak of each approved mix. The color of the true-peak number shows how close it is to 0 dBTP. "Night Signal" is now v8, not the v7 you inspected in Module 5.'));
    assert.ok(read(`${MA}/masteringContent.ts`).includes("{ field: 'Approved version (email)', value: 'v8'"));
  });
});

// ── Miking ───────────────────────────────────────────────────────────────────

describe('D98 Miking (06-41 … 12-36)', async () => {
  it('06-41: the kit lessons open with their own START words plus the eight-module line', () => {
    const s = read(`${MK}/shared/kitPages/PKitOrient.tsx`);
    assert.ok(s.includes('<Body>{`${words.start} ${JOURNEY_LENGTH_LINE}`}</Body>'));
    assert.ok(s.includes("import { JOURNEY_LENGTH_LINE } from '../../../engine/journey.ts';"));
    assert.doesNotMatch(s, /journeyIntro/);
    for (const f of ['m09Overheads', 'm10Room', 'm11Kit']) assert.match(read(`${MK}/${f}/copy.ts`), /start: 'This lesson is about [^']*'/, f);
  });
  it('06-53: THE AIM gives the djembe’s 40–60° window when the zone has a smallest angle', () => {
    const s = read(`${MK}/shared/handdrums/pages/HPlacement.tsx`);
    assert.ok(s.includes('The lab counts your aim as on target while the mic points ${exZone.aim.minOffAxis != null ? `${exZone.aim.minOffAxis}–${exZone.aim.maxOffAxis}° from straight down` : `within ${exZone.aim.maxOffAxis}° of straight down`}.'));
  });
  it('08-37: the reply to the player’s-end option says the exciter stays put and each note leaves at its hole', async () => {
    const { firstHoleCheck } = await import('../src/screens/lab/miking/lessons/shared/woodwinds/windItems.ts');
    const flute = firstHoleCheck('t', { noun: 'flute', player: 'flutist', end: 'the foot', exciter: 'the embouchure hole' } as never);
    const ex = (flute.options as string[])[0];
    assert.equal((flute.why as Record<string, string>)[ex], 'The embouchure hole starts the vibration but stays in one place. Each new note opens a different hole, and sound leaves there too.');
    // 08-41 (applied earlier)
    assert.ok(flute.explain.includes('each note up opens a hole nearer the player’s end of the tube'));
  });
  it('10-83: the omni setup names its own distance instead of "the same place"', async () => {
    const { E04_SETUPS } = await import('../src/screens/lab/miking/lessons/e04Duets/geometry.ts');
    const { SHARED_R } = await import('../src/screens/lab/miking/lessons/shared/ensemble/seatingVoices.ts');
    const omni = E04_SETUPS.find((s: { id: string }) => s.id === 'omni')!;
    assert.ok(omni.start.startsWith(`Each mouth about ${SHARED_R.arc / 10} cm away, in a quiet, good-sounding room;`), omni.start);
    assert.doesNotMatch(omni.start, /The same place/);
  });
  it('11-62: a good first calibrator reading says to log it and run, not the after-run verdict', () => {
    const s = read(`${MK}/shared/measure/CalibratorCheck.tsx`);
    assert.ok(s.includes("{`The meter shows ${fmtDb(pre)} against the stated ${sc.stated} dB. ${preOk ? (post === undefined ? 'That is inside the method’s tolerance: log this reading, then press RUN, READ AFTER.' : 'That is inside the method’s tolerance: it was logged, and the run went ahead.') : out.action}`}"));
    assert.match(s, /const preOk = out\.pre\.stable && out\.pre\.within;/);
  });
  it('11-67: the decay text names the fitted range: 10, 20 or 30 dB', async () => {
    const s = read(`${MK}/shared/measure/RoomTools.tsx`);
    assert.ok(s.includes('not the time it took to fall ${METRIC_RANGE[focus].from - METRIC_RANGE[focus].to} dB.`'));
    const { METRIC_RANGE } = await import('../src/screens/lab/miking/lessons/shared/measure/decay.ts');
    assert.deepEqual(['EDT', 'T20', 'T30'].map((m) => METRIC_RANGE[m as 'EDT'].from - METRIC_RANGE[m as 'EDT'].to), [10, 20, 30]);
  });
  it('11-72: CONTACT reads CRACKLE for the paper and SCRAPE for the chair', async () => {
    const { F03_COPY } = await import('../src/screens/lab/miking/lessons/f03Props/copy.ts');
    const cell = F03_COPY.sound!.cells.find((c) => c.k === 'CONTACT')!;
    assert.deepEqual(cell.byVariant?.paper, ['—', 'CRACKLE', 'DONE', 'SET DOWN']);
    assert.deepEqual(cell.byVariant?.chair, ['—', 'SCRAPE', 'DONE', 'SET DOWN']);
    assert.deepEqual(cell.at, ['—', 'SMALL CLICK', 'DONE', 'FINAL CONTACT']);
    // Lab text audit 2026-12-25: in F05 the keys stay in the hand, so event 4 is the
    // room alone: no final contact in the readouts or in the drawing.
    const { F05_COPY } = await import('../src/screens/lab/miking/lessons/f05Perspective/copy.ts');
    const f05 = (k: string) => F05_COPY.sound!.cells.find((c) => c.k === k)!.at;
    assert.deepEqual(f05('HAND'), ['MOVES IT', 'HOLDS', 'HOLDS', 'HOLDS']);
    assert.deepEqual(f05('CONTACT'), ['—', 'KEY ON KEY', 'DONE', 'DONE']);
    assert.match(read('src/screens/lab/miking/lessons/f05Perspective/soundArt.tsx'), /<PropStrike \{\.\.\.p\} carried \/>/);
    const prop = read('src/screens/lab/miking/lessons/f03Props/soundArt.tsx');
    assert.ok(prop.includes("carried ? '④ THE ROOM SENDS IT BACK' : s.words[2]") && prop.includes('{carried ? null : <Burst c={s.final}'));
    // the renderer reads byVariant
    assert.match(read('src/screens/lab/miking/lessons/shared/smallperc/pages/SSound.tsx'), /const at = c\.byVariant\?\.\[variant\] \?\? c\.at;/);
  });
  it('11-77: HAND keeps going on a pour and a stroke; ATTACK on TEXTURE catches and rubs on', async () => {
    const { F04_COPY } = await import('../src/screens/lab/miking/lessons/f04Impacts/copy.ts');
    const cells = F04_COPY.sound!.cells;
    const hand = cells.find((c) => c.k === 'HAND')!;
    assert.deepEqual(hand.byVariant?.water, ['POURS', 'POURING', 'POURING', 'DONE']);
    assert.deepEqual(hand.byVariant?.texture, ['STARTS', 'STROKING', 'STROKING', 'DONE']);
    assert.deepEqual(cells.find((c) => c.k === 'ATTACK')!.byVariant?.texture, ['—', 'CATCHES', 'RUBS ON', 'PAST']);
  });
  it('11-76 follow-ons: the hit is SHARP · BRIEF, never labelled LOUDEST; gain is set on the loudest part', () => {
    const c = read(`${MK}/f04Impacts/copy.ts`);
    assert.ok(c.includes("air: { plus: 'SHARP · BRIEF', minus: 'SHARP · BRIEF', rest: '—' }"));
    assert.doesNotMatch(c, /SHARP · LOUD/);
    assert.ok(c.includes("coupledNote: 'The same pour has a sharp start and a long, quiet end: set the gain on its loudest part, and let the tail finish — turning a fader down later cannot undo an overload.'"));
    assert.ok(read(`${MK}/f04Impacts/soundArt.tsx`).includes("hitMode ? 'SHARP · BRIEF' :"));
    assert.doesNotMatch(read(`${MK}/f04Impacts/soundArt.tsx`), /LOUDEST/);
    assert.ok(read(`${MK}/f04Impacts/lesson.ts`).includes("water: 'The water hits the surface. The entry and the splash are the attack, the first sharp moment.'"));
  });
  it('12-36: held nearer the wrong mouth, the omni verdict says BELOW, never "-16 dB above"', () => {
    const s = read(`${MK}/shared/broadcast/reporterPages.tsx`);
    assert.ok(s.includes('`Held ${where}: ${R.distDb >= 0 ? `the speaker’s voice is ${Math.round(R.distDb)} dB above the other voice by distance alone, and the mic is closer to the speaking mouth than to the loud source.` : `the speaker’s voice is ${Math.round(-R.distDb)} dB BELOW the other voice: the mic is nearer the wrong mouth.`} The pattern adds nothing: an omni hears all around.`'));
  });
});

// ── Production (Pre- and Post-Production) ────────────────────────────────────

describe('D98 Production (13-28 … 14-27)', async () => {
  it('13-28: a table cell prints the option words the learner tapped, in the packet and the PDF table', async () => {
    const { tableCellText, renderValue } = await import('../src/features/production/packet.ts');
    const choice = { columnId: 'mic', label: 'Mic', kind: 'choice' as const, options: [{ value: 'condenser_mic', label: 'Condenser microphone' }, { value: '32f', label: '32-bit float' }] };
    const multi = { columnId: 'fmt', label: 'Format', kind: 'multiChoice' as const, options: [{ value: '7_1_4', label: '7.1.4' }, { value: 'mastered_program', label: 'Mastered program or master' }] };
    const free = { columnId: 'note', label: 'Note', kind: 'text' as const };
    assert.equal(tableCellText(choice, 'condenser_mic'), 'Condenser microphone');
    assert.equal(tableCellText(choice, '32f'), '32-bit float');
    assert.equal(tableCellText(multi, '7_1_4, mastered_program'), '7.1.4, Mastered program or master');
    assert.equal(tableCellText(multi, ''), '');
    assert.equal(tableCellText(free, 'as typed, kept'), 'as typed, kept');
    assert.equal(tableCellText(choice, undefined), '');
    const html = renderValue({ fieldId: 't', label: 'T', kind: 'table', columns: [choice, multi] } as never, [{ mic: 'condenser_mic', fmt: '7_1_4' }]);
    assert.ok(html.includes('<td>Condenser microphone</td><td>7.1.4</td>'), html);
    assert.match(read('src/features/production/packet.ts'), /rows: \(raw as Record<string, unknown>\[\]\)\.map\(\(r\) => cols\.map\(\(c\) => tableCellText\(c, r\?\.\[c\.columnId\]\)\)\),/);
  });
  it('13-45, 13-49, 13-51: the three rewritten Pre-Production lines', () => {
    assert.ok(read('src/features/production/preprod/stage1.data.ts').includes('Every round beyond the number you priced is unpaid work, and it takes time away from your next project.'));
    assert.ok(read('src/features/production/preprod/stage5.data.ts').includes('help: "Talkback is how the engineer speaks to the performers without walking over to them. Choose the method now, and test it at line check."'));
    const s4 = read('src/features/production/preprod/stage4.data.ts');
    assert.ok(s4.includes('Nobody plans to skip the line check, the break, the changeover or the backup. They simply are not on the sheet, so the time goes to something else. Then a fault is found with the audience already in, or the only copy of the recording goes home in one bag.'));
    assert.doesNotMatch(s4, /the drive in one bag/);
  });
  it('13-34 (applied earlier): the timecode finding title covers timecode as well as picture', () => {
    assert.ok(read('src/features/production/preprod/stage5.data.ts').includes('title: "Timecode or sync is required and there is no sync plan"'));
  });
  it('14-27: on a podcast the tuning can be settled without the key-and-scale answer it never shows', async () => {
    const { checkActivity, seedActivityProject } = await import('../src/features/production/activities.ts');
    const { POSTPROD_STAGES } = await import('../src/features/production/postprod/index.ts');
    const a = POSTPROD_STAGES.find((s: { activity?: { activityId: string } }) => s.activity?.activityId === 'add-without-erasing')!.activity!;
    const settled = (pathway: 'podcast' | 'live', target: string) => {
      const p = seedActivityProject('postprod', pathway, a);
      p.values['build.correction_decision'] = 'agreed';
      p.values['build.correction_scope'] = ['pitch'];
      p.values['build.correction_target'] = target;
      p.values['build.correction_guards'] = ['vibrato'];
      p.values['build.correction_compared'] = 'yes';
      return !checkActivity('add-without-erasing', p).unmet.some((c: { id: string }) => c.id === 'correction-settled');
    };
    assert.equal(settled('podcast', ''), true, 'a podcast never sees the scale question');
    assert.equal(settled('live', ''), false, 'live shows the scale question, so it still asks for it');
    assert.equal(settled('live', 'A minor'), true);
  });
});

// ── Room Design ──────────────────────────────────────────────────────────────

describe('D98 Room Design (16-19, 16-29; 16-14 applied earlier)', async () => {
  const M = await import('../src/screens/lab/roomdesign/roomModel.ts');
  const a = M.analyze(M.defaultDesign());
  it('16-19: the early-reflection line counts the STRONG ones, and never "1 reflection … reach"', () => {
    const n = M.earlyUntreatedWallReflections(a.reflections).length;
    assert.ok(n > 0);
    const line = a.suggestions.find((s: { text: string }) => s.text.startsWith('Strong early wall reflections reaching the listener untreated'))!;
    assert.ok(line.text.startsWith(`Strong early wall reflections reaching the listener untreated (within 15 ms of the direct sound): ${n}.`), line.text);
  });
  it('16-29: a mode is "the first length mode (34.3 Hz)", never "the L-axis mode", in all three places', () => {
    assert.equal(M.firstModeName({ axis: 'L', f: 34.3 }), 'first length mode (34.3 Hz)');
    assert.equal(M.firstModeName({ axis: 'W', f: 42.9 }), 'first width mode (42.9 Hz)');
    assert.equal(M.firstModeName({ axis: 'H', f: 70 }), `first height mode (${M.fmtHz(70)})`);
    assert.ok(a.suggestions.some((s: { text: string }) => s.text.includes('near a null of the first length mode (34.3 Hz)')));
    for (const s of a.suggestions) assert.doesNotMatch(s.text, /-axis/);
    const d = M.defaultDesign();
    const lay = d.layouts[0];
    const moved = { ...d, layouts: [lay, { ...lay, listener: { ...lay.listener, y: lay.listener.y + 1.2 } }] };
    for (const x of M.diffLayouts(moved, 0, 1)) assert.doesNotMatch(x.text, /-axis/);
    assert.ok(read('src/screens/lab/roomdesign/roomModel.ts').includes('text: `At the ${firstModeName(za.mode)} the listener moves'));
    assert.ok(read('src/screens/lab/roomdesign/modules/modReview.tsx').includes('k={firstModeName(z.mode)}'));
  });
  it('16-14 (applied earlier): a very dead room tempts too much reverb', () => {
    assert.ok(read('src/screens/lab/roomdesign/roomModel.ts').includes('it tempts you to add too much reverb, so mixes sound too wet elsewhere'));
  });
});

// ── Stage Plot ───────────────────────────────────────────────────────────────

describe('D98 Stage Plot (17-22 … 17-36)', async () => {
  const NOW = 1_800_000_000_000;
  const { spFromTemplate } = await import('../src/features/stageplot/spTemplates.ts');
  const Mdl = await import('../src/features/stageplot/spModel.ts');
  const { spReview } = await import('../src/features/stageplot/spReview.ts');
  const P = await import('../src/features/stageplot/spPacket.ts');
  const { spTextSummary } = await import('../src/features/stageplot/spDerive.ts');
  const four = () => spFromTemplate('four-piece', { id: 'p-four', now: NOW, band: 'The Example Four' });
  const byLabel = (p: ReturnType<typeof four>, l: string) => p.inputs.find((i) => i.label === l)!;
  it('17-22: the packet asks the venue nothing it cannot do about a broken stereo pair', () => {
    const p = four();
    const q = Mdl.spRemoveInput(p, byLabel(p, 'Keys R').id);
    const issue = spReview(q).find((i) => i.rule === 'pair-broken')!;
    assert.ok(issue.text.includes('Put the other side back, or make this a mono request.'), 'the screen text stays');
    const lines = P.spUnresolved(spReview(q));
    assert.ok(lines.includes('Keys L: only one side of this stereo pair is listed, so stereo or mono is to be confirmed.'), lines.join('\n'));
    assert.ok(!lines.some((l) => l.includes('Put the other side back')));
  });
  it('17-23: a DI with no channel reads "no DI channel is listed on it yet" in the packet', () => {
    const p = four();
    const line = Mdl.spUpdateInput(p, byLabel(p, 'Bass DI').id, { capture: 'line' });
    const issue = spReview(line).find((i) => i.rule === 'di-unused')!;
    assert.ok(issue.packetText?.endsWith(': no DI channel is listed on it yet.'), issue.packetText);
    assert.ok(!P.spUnresolved(spReview(line)).some((l) => l.includes('Remove it, or put a channel on it')));
  });
  it('17-24, 17-25: a stage box and a choir have packet words; "choir’s" is curly', () => {
    const s = read('src/features/stageplot/spReview.ts');
    assert.ok(s.includes('packetText: `${name}: no input is listed on this stage box yet.`'));
    assert.ok(s.includes('packetText: `${name} (${spChoirWords(spChoirOf(o))}) has ${m}. A choir this wide usually needs about ${want}, so the number is to be confirmed.`'));
    assert.ok(s.includes('or check the choir’s size on the stage.`'));
    assert.doesNotMatch(s, /choir's size/);
  });
  it('17-28: in the round the dock’s turn button names the side, as the OBJECT pad does', () => {
    const s = read('src/screens/lab/stageplot/StageArea.tsx');
    // (2026-12-20: a long typed side name shortens the key to FACE <NAME>; faceRoundLabel, pinned in textReviewSkippedFixes_D98_20261220)
    assert.ok(s.includes("? { label: faceRoundLabel(spRoundRef(p.stage)), onPress: () => commitTurn(0), a11y: `Turn ${selName} to face the ${spRoundRef(p.stage)} side` }\n              : { label: 'FACE THE AUDIENCE'"));
    assert.ok(s.includes('`FACE THE ${ref.toUpperCase()} SIDE`'));
  });
  it('17-29: in the round the depth is measured from the far side, never from "upstage"', async () => {
    const G = await import('../src/screens/lab/stageplot/stage/stageGeom.ts');
    const round = Mdl.spSetStageShape(four(), { shape: 'round' });
    const on = G.stageAxisWords(round, 'y', 0.25);
    const off = G.stageAxisWords(round, 'y', -0.1);
    const past = G.stageAxisWords(round, 'y', 1.1);
    assert.match(on, /from the far side’s edge$|% of the way from the far side to the FOH side$/, on);
    assert.match(off, /past the far side’s edge$/, off);
    assert.match(past, /past the FOH side’s edge$/, past);
    for (const t of [on, off, past]) assert.doesNotMatch(t, /upstage|downstage/);
    // a rectangle keeps its stage directions
    assert.match(G.stageAxisWords(four(), 'y', -0.1), /behind the upstage edge$/);
  });
  it('17-36: a singer with only a wireless mic reads "No wired microphones", never "0 microphones"', () => {
    const p = Mdl.spAddPackage(Mdl.spNewProject({ id: 'p-solo-rf', now: NOW, band: 'Solo' }), 'vocal-wireless', { sourceLabel: 'Singer' }).p;
    const text = P.spDocText(P.spBuildDoc(P.spBuildSnapshot(p, { paper: 'letter', packet: 'full' }, NOW)));
    assert.ok(text.includes('No wired microphones.'), text);
    assert.ok(text.includes('1 wireless receiver output'));
    assert.doesNotMatch(text, /0 microphones/);
    const plain = spTextSummary(p);
    assert.ok(plain.includes('Wired microphones: none.'), plain);
    assert.doesNotMatch(plain, /Microphones: 0\./);
    // with wired microphones the count stays
    assert.match(P.spDocText(P.spBuildDoc(P.spBuildSnapshot(four(), { paper: 'letter', packet: 'full' }, NOW))), /\d+ microphones?\./);
  });
});
