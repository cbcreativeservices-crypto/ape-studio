/**
 * A lost sound output (owner 2026-12-05, Bluetooth headphones on the Pixel):
 * the sound MOVING to headphones stops it without muting; headphones going
 * away (or any unknown loss) still mutes. src/features/audio/audioOutputStore.ts (outputLostAction).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

// The app's own imports have no extension: resolve them as the other store tests do.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { isPrivateRoute, outputLostAction, ROUTE_SETTLE_MS } = await import('../src/features/audio/audioOutputStore.ts');

test('private routes: headphones, Bluetooth, USB, line out (both platforms)', () => {
  for (const r of ['Headphones', 'BluetoothA2DPOutput', 'BluetoothHFP', 'BluetoothLE', 'USBAudio', 'LineOut', 'HDMI', 'AirPlay', 'CarAudio']) {
    assert.equal(isPrivateRoute(r), true, r);
  }
  for (const r of ['Speaker', 'Receiver', 'unknown', '', null, undefined]) {
    assert.equal(isPrivateRoute(r), false, String(r));
  }
});

test('the sound moved to headphones: stop, keep output on', () => {
  assert.equal(outputLostAction('stream-error', 'Headphones'), 'stop'); // Android, Bluetooth connected
  assert.equal(outputLostAction('config-change', 'BluetoothA2DPOutput'), 'stop'); // iOS
});

test('headphones gone, or anything unknown: mute, as before', () => {
  assert.equal(outputLostAction('device-removed', 'Headphones'), 'mute');
  assert.equal(outputLostAction('device-removed', 'Speaker'), 'mute');
  assert.equal(outputLostAction('stream-error', 'Speaker'), 'mute');
  assert.equal(outputLostAction('stream-error', 'unknown'), 'mute');
  assert.equal(outputLostAction('config-change', undefined), 'mute');
  assert.equal(outputLostAction('media-services-reset', 'Headphones'), 'mute');
  assert.equal(outputLostAction(undefined, 'Headphones'), 'mute');
});

test('the route is read after a short settle, not at once', () => {
  assert.ok(ROUTE_SETTLE_MS >= 200 && ROUTE_SETTLE_MS <= 1000);
});
