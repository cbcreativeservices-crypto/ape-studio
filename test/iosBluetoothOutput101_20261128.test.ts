/**
 * Owner 2026-11-28 (iPhone test build 41): with a Bluetooth headset connected,
 * the engine still played on the iPhone speaker. AVAudioSession .playAndRecord
 * routes output to Bluetooth headphones ONLY with .allowBluetoothA2DP; the
 * category never had it (since 2026-07). Every setCategory in the engine must
 * carry it. A2DP is output-only, so the measurement mic stays built-in; the
 * HFP option (.allowBluetooth, which would switch the MIC to the headset) must
 * never appear. Native: rides the 1.0.1 store build, never an OTA.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const SWIFT = readFileSync(new URL('../modules/ape-dsp/ios/ApeDspModule.swift', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('iPhone engine output reaches Bluetooth headphones', () => {
  it('every setCategory call allows Bluetooth A2DP output', () => {
    const calls = SWIFT.match(/session\.setCategory\([^\n]*\)/g) ?? [];
    assert.equal(calls.length, 2, 'the generator-only and the capture categories');
    for (const c of calls) assert.match(c, /\.allowBluetoothA2DP/, c);
  });
  it('the headset microphone (HFP) is never allowed: measurements keep the built-in mic', () => {
    assert.doesNotMatch(SWIFT, /\.allowBluetooth[,\]\s)]/);
    assert.doesNotMatch(SWIFT, /\.allowBluetoothHFP/);
  });
});
