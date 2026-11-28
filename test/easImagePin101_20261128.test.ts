/**
 * Owner 2026-11-28 ("Go with all four"): pin the EAS iOS image for production
 * to `sdk-57` (Xcode 26.6 per docs.expo.dev/build-reference/infrastructure).
 * Declared Age Range needs Xcode 26.2+, and the `latest`/Xcode 27 image would
 * need scene support on SDK 57. Read the Xcode line in the build log anyway.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const eas = JSON.parse(readFileSync(new URL('../eas.json', import.meta.url), 'utf8').replace(/\r\n/g, '\n'));

describe('1.0.1 EAS iOS image pin', () => {
  it('production iOS builds use the sdk-57 image, never latest', () => {
    assert.equal(eas.build.production.ios.image, 'sdk-57');
  });
  it('the preview (test) build matches: sdk-57 image, installable Android APK', () => {
    assert.equal(eas.build.preview.ios.image, 'sdk-57');
    assert.equal(eas.build.preview.android.buildType, 'apk');
  });
});
