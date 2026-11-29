# AP&E governance decisions — 2026-11-28 (1.0.1 day)

## D124 · Delay lab ping-pong wording (owner 2026-11-28, "Yes, add that hint", "Approve as written", "Version A")
- Guided step 5 and the explore try-this line say TIME 250 ms, FDBK 75%, MIX 100% WET, then PING-PONG on, so the left-right bounce is heard. The try-this line uses the owner's Version A (≤ 200 characters). Text only (update branch 78174e30, merged into 1.0.1).
- Reason: at TIME 500 ms on CLICK 120 the left and right echoes land on the beat together and 25% feedback is quiet, so ping-pong sounded mono. Not a defect.

## D125 · iPhone lab sound plays through Bluetooth headphones (owner 2026-11-28, "Yes, fix it")
- Both `AVAudioSession.setCategory(.playAndRecord, …)` calls in `modules/ape-dsp/ios/ApeDspModule.swift` carry `.allowBluetoothA2DP`. Never `.allowBluetooth` / HFP (that drops to call quality). Pinned by test/iosBluetoothOutput101_20261128.test.ts. Native: 1.0.1 only (5a8abc56). Proven on iOS test build 42 ("It switches", "In time, they bounce").

## D126 · 1.0.1 store builds and submission (owner 2026-11-28, "Yes, start them", "yes, submit let comp a know")
- Built from forum-next-build e4579f1f: Android 1.0.1 (25) and iOS 1.0.1 (44). iOS needed a new App Store profile (Declared Age Range) made in an interactive build with the owner's Apple sign-in.
- iOS uploaded with `eas submit` (ASC App ID 6813607582). Android uploaded by hand (no Google service-account key on EAS).
- Submitted (owner, via Comp A): iOS Waiting for Review, manual release; Android in review, managed publishing, published only together with Apple. No OTA during review (D74).
- Store forms (Comp A): Play content rating re-done (3+/E/PEGI 3 + Users Interact, In-App Purchases); 3 in-app products age-rated 13+ (Texas); Data safety and App Privacy unchanged; Texas significant change = not significant.

## D127 · Privacy Policy 3.5 (owner 2026-11-28, "publish 3.5"; then the Section 7 GO)
- Live, effective November 28, 2026 (deploy 906f9118): Section 22 says the app may ask Apple or Google for an age range before an 18+ area, and that answer stays on the device. Appendix B row 3.5 added.
- Section 7's leftover sentence "We use limited information to measure our own advertising, as described in Section 15." deleted (deploy c125610e); version and date unchanged.

## D128 · Effects labs: CLICK hands the fader to TEMPO (owner 2026-11-28, "switch the fader to TEMPO when CLICK is picked")
- Picking CLICK as the source binds the fader to the click tempo at once (chooser `bindOnPick`). JS only, update branch eef97872, NOT published: it goes out after the 1.0.1 review, published twice (runtimes 23/39, then 1.0.1).
- Owner asked whether it must ride in 1.0.1: no. The 5-second startup update wait in 1.0.1 means a new install loads the newest update.
