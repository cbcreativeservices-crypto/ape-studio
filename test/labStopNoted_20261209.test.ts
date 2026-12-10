/**
 * Pass 1b follow-up 2026-12-09: every generator lab's deliberate ■ notes the
 * stop (noteLabSoundStopped), so a headphone restart waiting ~300 ms for the
 * route to settle can never bring the tone back while the lab reads STOPPED.
 * FxLabScreen and useStopOnBlur already did; these are the rest.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

/** [file, the user ■ stop function(s) that must note the stop] */
const LABS: Array<[string, string[]]> = [
  ['src/screens/lab/OscillatorLabScreen.tsx', ['const stopTone = useCallback(']],
  ['src/screens/lab/NoiseLabScreen.tsx', ['const stopNoise = useCallback(']],
  ['src/screens/lab/SignalChainLabScreen.tsx', ['const stop = useCallback(']],
  ['src/screens/tools/SignalGenScreen.tsx', ['const onStop = async () =>']],
  ['src/screens/lab/FmLabScreen.tsx', ['const stop = useCallback(']],
  ['src/screens/lab/BassLabScreen.tsx', ['const stopNote = useCallback(']],
  ['src/screens/lab/HarmonographLabScreen.tsx', ['const stopInterval = useCallback(']],
  ['src/screens/lab/AutotuneLabScreen.tsx', ['const stop = useCallback(']],
  ['src/screens/lab/foundations/FoundationsCourseScreen.tsx', ['const stop = useCallback(']],
  ['src/screens/lab/foundations/FoundationsPlaygroundScreen.tsx', ['const stop = useCallback(']],
  ['src/screens/lab/cymatics/useDriveTone.ts', ['const stop = useCallback(']],
  ['src/screens/lab/cymatics/modules/modHarmony.tsx', ['const stop = useCallback(']],
  ['src/screens/lab/digital/modules/modAnalog.tsx', ['const stop = useCallback(']],
  ['src/screens/lab/eq/modules/eqAudition.tsx', ['const stop = useCallback(']],
  ['src/screens/lab/HarmonicsView.tsx', ['const stopTone = useCallback(', 'const stopAll = useCallback(']],
];

/** The body of the function that starts at `head` (up to its closing `};` / `}, [`). */
function body(src: string, head: string): string {
  const at = src.indexOf(head);
  assert.ok(at >= 0, `missing ${head}`);
  const rest = src.slice(at);
  const end = rest.search(/\n {2}\}(, \[|;)/);
  assert.ok(end > 0, `no end for ${head}`);
  return rest.slice(0, end);
}

describe('every generator lab ■ notes the stop for the headphone restart', () => {
  for (const [file, heads] of LABS) {
    it(`${file} imports and calls noteLabSoundStopped in its ■ path`, () => {
      const src = code(file);
      assert.match(src, /import \{ noteLabSoundStopped \} from '(\.\.\/)+features\/audio\/labOutputOwner';/);
      for (const head of heads) {
        const b = body(src, head);
        assert.match(b, /noteLabSoundStopped\(\);/, `${head} in ${file}`);
      }
    });
  }

  it('a supersede guard inside a start never notes a stop (not a user ■)', () => {
    for (const [file] of LABS) {
      const src = code(file);
      for (const m of src.matchAll(/stop: \(_s, why\)[^\n]*(\n[^\n]*){0,4}/g)) {
        assert.doesNotMatch(m[0], /noteLabSoundStopped/, file);
      }
    }
  });
});
