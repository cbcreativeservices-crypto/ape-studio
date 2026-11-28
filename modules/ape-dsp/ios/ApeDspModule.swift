// ape-dsp — Expo Module (Swift): capture session + engine tap + lifecycle.
// Spike-0 scope (kickoff brief D2/D3/D5):
//  - AVAudioSession .playAndRecord, mode .measurement, VERIFIED after
//    activation (processedInput flag when not honored),
//  - Bluetooth-input detection (bluetoothInput flag — HFP is band-limited),
//  - actual sample-rate / IO-buffer read-back,
//  - route-change + interruption handling (pause/resume + core reset),
//  - RT-safe tap: mono-mix into the C++ ring, NOTHING else on the audio thread,
//  - pull-based frame access (synchronous Function, ≤30 Hz polled by JS).
import AVFoundation
import ExpoModulesCore
import UIKit

/// Hardware model identifier (e.g. "iPhone16,2") via uname — computed once. Used
/// as the community mic-catalog device key on iOS, where PlatformConstants does
/// not expose the model (owner 2026-08-21). Not user-identifying (same string
/// for every unit of a model).
private let apeDeviceModel: String = {
  var sysinfo = utsname()
  uname(&sysinfo)
  let machine = withUnsafeBytes(of: &sysinfo.machine) { raw -> String in
    let bytes = raw.prefix { $0 != 0 }
    return String(decoding: bytes, as: UTF8.self)
  }
  return machine.isEmpty ? "unknown" : machine
}()

public class ApeDspModule: Module {
  private let core = ApeDspCore()
  private var engine: AVAudioEngine?
  /// Did we actually install the input tap? Removing one we never added
  /// still goes through `engine.inputNode`, which is the access that
  /// crashed in Sentry APE-STUDIO-T — see stopCapture.
  private var tapInstalled = false
  private var running = false
  private var interrupted = false
  // Generator output (engine build 2026-07-23): its own AVAudioEngine so the
  // tone/noise generator runs with OR without capture. Q4 caps live in the
  // C++ core — this layer only renders.
  private var outEngine: AVAudioEngine?
  private var outNode: AVAudioSourceNode?
  /// OUTPUT LATENCY (engine 12, must-do D85 (a)): ms from a sample the output
  /// graph renders now to the moment it is heard, or -1 = not known now (no
  /// output graph running). Written on MAIN only (refreshOutputLatency), read
  /// by the JS-thread Function under the lock.
  private let outLatencyLock = NSLock()
  private var outLatencyMsCache: Double = -1

  // Info snapshot (refreshed on start + route change).
  private var sampleRate: Double = 0
  private var bufferDuration: Double = 0
  private var measurementMode = false
  private var bluetoothInput = false
  private var routeName = ""
  private var inputPortType = ""
  private var inputUID: String?
  // Current OUTPUT route + the route-aware speaker-safety high-pass cutoff.
  private var outputRoute = "unknown"
  private let speakerHpfHz = 150.0  // matches JS speakerSafety SPEAKER_HPF_HZ
  private var restarting = false
  private var lastError = ""
  private var stopReason = ""
  private var events: [String] = []
  /// USER INTENT — true from start() until js-stop/destroy (or an interruption
  /// that iOS says not to resume). The recovery watchdog works toward this.
  private var desiredRunning = false
  private var watchdog: DispatchSourceTimer?
  /// The app is in the BACKGROUND (UIApplication notifications, main queue).
  /// Capture is closed there and never (re)opened there — Sentry APE-STUDIO-T.
  private var inBackground = false

  private func logEvent(_ s: String) {
    let t = Date().timeIntervalSince1970
    events.append("\(String(format: "%.1f", t.truncatingRemainder(dividingBy: 10000))) \(s)")
    if events.count > 14 { events.removeFirst() }
  }

  public func definition() -> ModuleDefinition {
    Name("ApeDsp")

    // HEADPHONES UNPLUGGED / BLUETOOTH DROPPED (next-build queue, 2026-09-30).
    // Sent after every output voice has been stopped natively; the JS side
    // (AudioOutputGate) silences the app so each screen shows STOPPED.
    // "onInputSilenced" is Android's (engine 10: another app silenced the mic);
    // declared here too so both platforms expose the same surface. iOS never
    // sends it — there the OS INTERRUPTS the session instead (handled below).
    Events("onOutputLost", "onInputSilenced")

    AsyncFunction("start") { (promise: Promise) in
      self.desiredRunning = true
      self.requestPermissionAndStart(promise: promise)
    }

    // MAIN QUEUE (Sentry APE-STUDIO-T): Expo ran this on a background queue,
    // racing the route/interruption observers (main) that also stop/restart
    // the engine — the crash was a js-stop touching the input node while the
    // session was being torn down behind a backgrounded app.
    AsyncFunction("stop") { () -> Void in
      self.desiredRunning = false
      self.stopCapture(reason: "js-stop")
    }.runOnQueue(.main)

    // Synchronous pull — small dictionary at display rate (≤30 Hz from JS).
    Function("getFrame") { () -> [String: Any] in
      var frame: [String: Any] = self.core.frame()
      frame["processedInput"] = !self.measurementMode
      frame["bluetoothInput"] = self.bluetoothInput
      frame["interrupted"] = self.interrupted
      return frame
    }

    Function("getInfo") { () -> [String: Any] in
      return self.infoDict()
    }

    Function("resetPeakHold") { () -> Void in
      self.core.resetPeakHold()
    }

    // ---- Engine build (2026-07-23): analysis config + per-tool frames ----
    // All pull-based at ≤30 Hz (spike bridge rules). Scalars/small arrays ride
    // the dictionary bridge; spectrum + waveform arrays ride Data (Uint8Array
    // on the JS side — the typed-array path required at spectrogram sizes).

    Function("setEngineConfig") { (config: [String: Any]) -> Void in
      self.core.setEngineConfig(config)
    }
    Function("getMeterFrame") { () -> [String: Any] in
      var f: [String: Any] = self.core.meterFrame()
      f["processedInput"] = !self.measurementMode
      f["bluetoothInput"] = self.bluetoothInput
      f["interrupted"] = self.interrupted
      return f
    }
    Function("getBandsFrame") { () -> [String: Any] in
      return self.core.bandsFrame()
    }
    Function("getPitchFrame") { () -> [String: Any] in
      return self.core.pitchFrame()
    }
    Function("getSpectrumMeta") { () -> [String: Any] in
      return self.core.spectrumMeta()
    }
    Function("getSpectrumData") { () -> Data in
      return self.core.spectrumData()
    }
    Function("getWaveformData") { () -> Data in
      return self.core.waveformData()
    }
    Function("resetLeq") { () -> Void in
      self.core.resetLeq()
    }

    // ---- RT60 guided capture (spec §13) ----
    Function("rt60Arm") { () -> Void in
      self.core.rt60Arm()
    }
    Function("rt60Cancel") { () -> Void in
      self.core.rt60Cancel()
    }
    Function("getRt60Frame") { () -> [String: Any] in
      return self.core.rt60Frame()
    }

    // ---- Generator (Tool 6). Q4 caps enforced in the C++ core. ----
    // MAIN QUEUE, every engine-touching start/stop (Sentry APE-STUDIO-T sweep,
    // 2026-10-08): Expo runs an AsyncFunction on a background queue by
    // default, where it raced the route / interruption / background observers
    // (all on main) that stop and tear down the same AVAudioEngines.
    AsyncFunction("genStart") { (promise: Promise) in
      do {
        try self.startGeneratorOutput()
        self.core.genStart()
        promise.resolve(self.core.genStatus())
      } catch {
        promise.reject("E_GEN_START", "Could not start audio output: \(error.localizedDescription)")
      }
    }.runOnQueue(.main)
    AsyncFunction("genStop") { () -> Void in
      self.core.genStop()
      self.teardownOutputIfIdle()
    }.runOnQueue(.main)
    Function("genSet") { (params: [String: Any]) -> Void in
      // ORDER MATTERS: every target key ("frequency", "levelDb", "sweep",
      // "additive", …) is marshaled BEFORE "mode". setMode() arms the core's
      // retrigger, and the RT render callback can land between two native
      // calls — mode-first would let one buffer render the PREVIOUS targets
      // (e.g. sine→additive sounding the stale/default model for ~5–10 ms).
      // Targets-first means the retrigger always fires with the new state in
      // place. Same ordering in ApeDspModule.kt — keep them in sync.
      if let f = params["frequency"] as? Double { self.core.genSetFrequency(f) }
      if let l = params["levelDb"] as? Double { self.core.genSetLevelDb(l) }
      if let bpm = params["clickBpm"] as? Double { self.core.genSetClickBpm(bpm) }
      if let s = params["sweep"] as? [String: Any],
         let s0 = s["startHz"] as? Double, let s1 = s["endHz"] as? Double,
         let secs = s["seconds"] as? Double {
        self.core.genSetSweepStart(s0, end: s1, seconds: secs, repeat: (s["repeat"] as? Bool) ?? true)
      }
      // ADDITIVE (HV-2): flat [f0, a1..a12, p1..p12] — 25 numbers (Hz, 0..1,
      // degrees). Same ordering on Android/JS. Drop the call if any element is
      // non-numeric (mirrors the sweep all-or-nothing guard); the core ignores
      // short arrays. Booleans are REJECTED explicitly: JS true/false bridge
      // as NSNumber (CFBoolean) and would silently coerce to 1/0 here while
      // Android's `as? Number` check drops the whole call — mirror Android's
      // strictness so malformed payloads behave identically cross-platform.
      // NOTE: "frequency" retunes the SINE path only — retuning the additive
      // f0 means resending the full additive array.
      if let arr = params["additive"] as? [Any] {
        let boolTypeID = CFBooleanGetTypeID()
        let vals = arr.compactMap { (v: Any) -> Double? in
          guard let n = v as? NSNumber, CFGetTypeID(n) != boolTypeID else { return nil }
          return n.doubleValue
        }
        if vals.count == arr.count {
          self.core.genSetAdditive(vals.map { NSNumber(value: $0) })
        }
      }
      // STEREO dual-oscillator (hard-panned L/R) — { on, fL, fR }. Targets-first.
      if let st = params["stereo"] as? [String: Any],
         let fL = st["fL"] as? Double, let fR = st["fR"] as? Double {
        self.core.genSetStereo((st["on"] as? Bool) ?? false, freqL: fL, freqR: fR)
      }
      // DUAL mono pair (engine 8, GenMode::Dual) — { freqB, levelB }. Targets-
      // first like the rest (before mode). Same shape on Android/JS.
      if let d = params["dual"] as? [String: Any], let fB = d["freqB"] as? Double {
        self.core.genSetDual(fB, levelB: (d["levelB"] as? Double) ?? 1.0)
      }
      // STEREO SPREAD (engine 10, Stereo Imaging lab) — radians, 0 = mono.
      // NSNumber like "mode": a JS 0 must clear it on every bridge type.
      // Targets-first (before mode). Same key on Android/JS.
      if let sp = (params["stereoSpreadRad"] as? NSNumber)?.doubleValue {
        self.core.genSetStereoSpread(sp)
      }
      // FM voice (wave-2, engineVersion 7) — { ratio, index, decaySec }.
      // Targets-first like the rest (before mode). Same shape on Android/JS.
      if let fm = params["fm"] as? [String: Any],
         let ratio = fm["ratio"] as? Double, let index = fm["index"] as? Double {
        self.core.genSetFm(ratio, index: index, decay: (fm["decaySec"] as? Double) ?? 0.0)
      }
      // CLIP (engine 13, GenMode::Clip) — { loop, gainDb }: loop (default true)
      // or one-shot; gainDb relative to the level, ≤ 0 (clamped in the core).
      // Targets-first (before mode). Same shape on Android/JS.
      if let c = params["clip"] as? [String: Any] {
        self.core.genSetClipLoop((c["loop"] as? Bool) ?? true,
                                 gainDb: (c["gainDb"] as? NSNumber)?.doubleValue ?? 0.0)
      }
      // JS numbers bridge to Swift as Double/NSNumber, NEVER Int — `as? Int`
      // silently failed, so setMode was never called and the generator stayed at
      // its default GenMode::Off: it rendered PURE SILENCE while genStatus still
      // reported RUNNING + level (root cause of "no sound", owner 2026-08-14).
      // Read via NSNumber so any numeric bridge type sets the mode.
      if let m = (params["mode"] as? NSNumber)?.intValue { self.core.genSetMode(Int32(m)) }
    }
    Function("genUnlockCap") { () -> Void in
      self.core.genUnlockCap()
    }
    Function("genRelockCap") { () -> Void in
      self.core.genRelockCap()
    }
    Function("genStatus") { () -> [String: Any] in
      return self.core.genStatus()
    }
    // CLIP source (engine 13, build must-do D16 / A15). Decodes a LOCAL file
    // (the app cache — never a URL, never shared storage) with AVAudioFile on
    // Expo's background queue for AsyncFunctions: never main, never the render
    // thread. It touches no AVAudioEngine, so unlike genStart it does not need
    // main. The float PCM goes to the core at the FILE's rate (the core
    // resamples at render time) and is swapped in lock-free. Plays through
    // genSet({ mode: 15, clip: {...} }) + genStart like every generator signal,
    // under the same Q4 cap. Same name, shape and error codes on Android.
    AsyncFunction("loadClip") { (uri: String) -> [String: Any] in
      return self.decodeAndLoadClip(uri: uri)
    }
    Function("unloadClip") { () -> Void in
      self.core.genUnloadClip()
    }
    // OUTPUT LATENCY (engine 12, must-do D85 (a)): the effect labs shift the
    // drawn CLICK by it so the picture meets the HEARD click. Returns the value
    // last read on main (at generator start and on every route change) and
    // asks main for a fresh read, so a poll is never more than one call stale
    // and AVAudioSession is only touched on main. -1 = not known now. Same name
    // and units on Android.
    Function("outputLatencyMs") { () -> Double in
      self.outLatencyLock.lock()
      let ms = self.outLatencyMsCache
      self.outLatencyLock.unlock()
      DispatchQueue.main.async { [weak self] in self?.refreshOutputLatency() }
      return ms
    }
    // ---- Effects chain (one scalar setter for the whole roster) ----
    // effectId = apedsp::fx::Id, passed through unchanged (LOW CUT = 9 from engine 11).
    Function("fxSet") { (effectId: Int, paramId: Int, value: Double) -> Void in
      self.core.fxSet(Int32(effectId), param: Int32(paramId), value: value)
    }
    Function("fxReset") { () -> Void in
      self.core.fxReset()
    }
    Function("fxGrStatus") { () -> [Double] in
      return self.core.fxGrStatus().map { $0.doubleValue }
    }

    // ---- Wave-2 expansion voices (engineVersion 7). All three output voices
    // share ONE output graph: every start ensures it; every stop tears it down
    // only when generator + binaural + modular are ALL idle. ----
    AsyncFunction("binStart") { (promise: Promise) in
      do {
        try self.startGeneratorOutput()
        self.core.binStart()
        promise.resolve(self.core.binStatus())
      } catch {
        promise.reject("E_BIN_START", "Could not start audio output: \(error.localizedDescription)")
      }
    }.runOnQueue(.main)
    AsyncFunction("binStop") { () -> Void in
      self.core.binStop()
      self.teardownOutputIfIdle()
    }.runOnQueue(.main)
    // Source i (0..2): { on, type (0 sine·1 white·2 pink), freq, levelDb,
    // azDeg (−180..180, + = right), dist (m) }. Ramped natively — drag-rate safe.
    Function("binSet") { (sourceIdx: Int, params: [String: Any]) -> Void in
      self.core.binSetSource(
        Int32(sourceIdx),
        on: (params["on"] as? Bool) ?? false,
        type: Int32(((params["type"] as? NSNumber)?.intValue) ?? 0),  // JS num → NSNumber, not Int
        freq: (params["freq"] as? Double) ?? 440.0,
        levelDb: (params["levelDb"] as? Double) ?? -20.0,
        az: (params["azDeg"] as? Double) ?? 0.0,
        dist: (params["dist"] as? Double) ?? 1.0)
    }
    Function("binStatus") { () -> [String: Any] in
      return self.core.binStatus()
    }

    AsyncFunction("modStart") { (promise: Promise) in
      do {
        try self.startGeneratorOutput()
        self.core.modStart()
        promise.resolve(self.core.modStatus())
      } catch {
        promise.reject("E_MOD_START", "Could not start audio output: \(error.localizedDescription)")
      }
    }.runOnQueue(.main)
    AsyncFunction("modStop") { () -> Void in
      self.core.modStop()
      self.teardownOutputIfIdle()
    }.runOnQueue(.main)
    Function("modSet") { (param: Int, value: Double) -> Void in
      self.core.modSet(Int32(param), value: value)
    }
    Function("modStatus") { () -> [String: Any] in
      return self.core.modStatus()
    }

    OnCreate {
      self.observeNotifications()
      self.startWatchdog()
      // applicationState is main-thread only.
      DispatchQueue.main.async {
        self.inBackground = UIApplication.shared.applicationState == .background
      }
    }

    OnDestroy {
      self.desiredRunning = false
      self.stopWatchdog()
      self.stopCapture(reason: "module-destroy")
      self.core.genStop()
      self.core.binStop()
      self.core.modStop()
      self.outEngine?.stop()
      self.outEngine = nil
      self.outNode = nil
      self.observers.forEach { NotificationCenter.default.removeObserver($0) }
      self.observers.removeAll()
    }
  }

  // MARK: - Generator output graph (engine build 2026-07-23; shared by the
  // wave-2 voices since engineVersion 7)

  /// Tear the shared output graph down once EVERY output voice (generator,
  /// binaural, modular) is idle — after a delay that lets the 10 ms fades
  /// finish. Any voice restarting during the wait keeps the graph.
  private func teardownOutputIfIdle() {
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) {
      if let e = self.outEngine, !self.core.anyOutputRunning() {
        e.stop()
        self.outEngine = nil
        self.outNode = nil
        self.refreshOutputLatency()  // no graph → -1
      }
    }
  }

  private func startGeneratorOutput() throws {
    if let e = outEngine, e.isRunning { return }
    let session = AVAudioSession.sharedInstance()
    // Reuse the capture category when capture runs; otherwise configure a
    // playback-capable session (still playAndRecord so a later capture start
    // does not fight the category).
    if !running {
      // .allowBluetoothA2DP (owner 2026-11-28, iPhone test build 41): without it
      // iOS never routes .playAndRecord output to Bluetooth headphones — the
      // engine played on the speaker with a headset connected. A2DP is OUTPUT
      // only: the mic stays the built-in one (never the headset's HFP mic).
      try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetoothA2DP])
      try session.setActive(true, options: [])
    }
    // While capture runs, ONE core serves both directions: keep the rate the
    // mic tap delivers (iPad pass 2026-10-07) — re-rating it to the session's
    // read-back here would detune a running meter/spectrogram the moment a
    // tone starts.
    let sr = running && sampleRate > 0 ? sampleRate : (session.sampleRate > 0 ? session.sampleRate : 48_000)
    core.configureSampleRate(sr)
    // STEREO output (2-ch, deinterleaved float — standardFormat gives one buffer
    // per channel). Mono content plays L==R; stereo lab tools (Harmonograph)
    // hard-pan L/R. Falls back to mono if only one buffer is presented.
    guard let format = AVAudioFormat(standardFormatWithSampleRate: sr, channels: 2) else {
      throw NSError(domain: "ApeDsp", code: 1,
                    userInfo: [NSLocalizedDescriptionKey: "no output format"])
    }
    let engine = AVAudioEngine()
    let node = AVAudioSourceNode(format: format) { [weak self] _, _, frameCount, audioBufferList -> OSStatus in
      guard let self else { return noErr }
      self.genRenderPulls &+= 1  // diagnostic — confirms the engine is pulling audio
      let abl = UnsafeMutableAudioBufferListPointer(audioBufferList)
      if abl.count >= 2, let lData = abl[0].mData, let rData = abl[1].mData {
        let l = lData.assumingMemoryBound(to: Float.self)
        let r = rData.assumingMemoryBound(to: Float.self)
        self.core.genRenderStereo(l, right: r, frames: frameCount)
      } else if let mData = abl.first?.mData {
        self.core.genRender(mData.assumingMemoryBound(to: Float.self), frames: frameCount)
      }
      return noErr
    }
    engine.attach(node)
    engine.connect(node, to: engine.mainMixerNode, format: format)
    // Explicitly wire mainMixer → hardware output and pin the mixer volume. The
    // auto-connection can silently fail to reach the speaker under .playAndRecord
    // (the core renders, ROUTE reads Speaker, yet no sound) — connecting the tail
    // of the graph by hand is the fix. (owner 2026-08-14)
    engine.connect(engine.mainMixerNode, to: engine.outputNode, format: nil)
    engine.mainMixerNode.outputVolume = 1.0
    genRenderPulls = 0
    engine.prepare()
    try engine.start()
    outEngine = engine
    outNode = node
    // Set the route-aware HPF for the current output before the first buffer.
    refreshOutputRouteAndHpf()
    logEvent("generator output STARTED (\(Int(sr)) Hz)")
  }

  // Diagnostic: output render-block pulls since the last generator start
  // (0 ⇒ the engine isn't running the graph). Read approximately from getInfo()
  // — a benign audio↔main-thread race, fine for a diagnostic.
  private var genRenderPulls = 0
  private var observers: [NSObjectProtocol] = []

  // MARK: - Permission + start

  private func requestPermissionAndStart(promise: Promise) {
    let session = AVAudioSession.sharedInstance()
    session.requestRecordPermission { granted in
      DispatchQueue.main.async {
        guard granted else {
          self.logEvent("mic permission DENIED")
          promise.reject("E_MIC_DENIED", "Microphone access is off — enable it in Settings.")
          return
        }
        do {
          try self.startCapture()
          self.lastError = ""
          promise.resolve(self.infoDict())
        } catch {
          self.stopCapture(reason: "start-failure")
          self.lastError = "start: \(error.localizedDescription)"
          promise.reject("E_CAPTURE_START", "Could not start audio capture: \(error.localizedDescription)")
        }
      }
    }
  }

  private func infoDict() -> [String: Any] {
    return [
      // v1 = Spike-0; v2 = engine build 2026-07-23; v3 = additive generator
      // (HV-2). Read from the C++ constant (apedsp::kEngineVersion via the
      // ApeDspCore accessor) — never hardcoded, so a core bump can't skew
      // getInfo() vs frame() vs Android.
      "engineVersion": ApeDspCore.engineVersion(),
      "sampleRate": sampleRate,
      "ioBufferDuration": bufferDuration,
      "measurementMode": measurementMode,
      "bluetoothInput": bluetoothInput,
      "routeName": routeName,
      "inputPortType": inputPortType,
      // Hardware model identifier (e.g. "iPhone16,2") for the community mic
      // catalog device key — iOS PlatformConstants can't provide this (2026-08-21).
      "model": apeDeviceModel,
      // Startup capture-health probe (C1): { inputStuck, dcOffset, probeReady }.
      "health": core.healthProbe(),
      "outputRoute": outputRoute,
      "running": running,
      "desiredRunning": desiredRunning,
      "lastError": lastError,
      "stopReason": stopReason,
      "events": events,
      "genRenderPulls": genRenderPulls,
    ]
  }

  private func startCapture() throws {
    if running { return }
    // ⛔ NEVER OPEN CAPTURE IN THE BACKGROUND (Sentry APE-STUDIO-T sweep,
    // 2026-10-08). This app has no background-audio mode: iOS suspends it and
    // tears the record session down behind it, so an engine built there is
    // built against an input that is about to vanish. The watchdog reopens
    // capture on return (desiredRunning is kept).
    if inBackground {
      throw NSError(domain: "ApeDsp", code: 4, userInfo: [
        NSLocalizedDescriptionKey: "the app is in the background",
      ])
    }
    let session = AVAudioSession.sharedInstance()

    // Category + MEASUREMENT mode (functional spec §1.2 — non-negotiable).
    // .allowBluetoothA2DP: Bluetooth headphones play the output (owner
    // 2026-11-28); input stays the built-in mic, so measurements are unchanged.
    try session.setCategory(.playAndRecord, mode: .measurement, options: [.defaultToSpeaker, .allowBluetoothA2DP])
    // Request, then READ BACK — the hardware decides (tech spec §2.1).
    try? session.setPreferredSampleRate(48_000)
    try? session.setPreferredIOBufferDuration(0.01)
    try session.setActive(true, options: [])
    // iPad: the built-in mic's best data source, omni (engine 10). Never
    // throws; a no-op on iPhone, on an external mic, or when iOS offers no
    // choice. Before refreshRouteInfo so the route snapshot reflects it.
    preferIPadOmniMic(session)

    refreshRouteInfo()

    // ⛔ No input route = no `engine.inputNode` (Sentry APE-STUDIO-T): touching
    // the input node builds it against the current input hardware, and with
    // none attached AVAudioEngine can dereference garbage before Swift can
    // throw. Refuse as an ordinary error; the watchdog retries once a route
    // exists.
    guard session.isInputAvailable, !session.currentRoute.inputs.isEmpty else {
      throw NSError(domain: "ApeDsp", code: 3, userInfo: [
        NSLocalizedDescriptionKey: "no microphone input is available",
      ])
    }

    let engine = AVAudioEngine()
    let input = engine.inputNode
    let format = input.inputFormat(forBus: 0)
    /**
     ⛔ iPad PASS 2026-10-07 (owner: "Spectrogram and SPL wheel meter did not
     work at all" on an iPad). Two provable hazards in the old order:

     1. A 0 Hz / 0-channel input format (no input route yet, the route still
        settling after setActive, another app holding the mic) makes
        `installTap` raise an Objective-C exception
        ("IsFormatSampleRateAndChannelCountValid") — Swift cannot catch it, so
        the app dies. Refuse it here as an ordinary error: JS shows CAPTURE
        ERROR + TRY AGAIN and the recovery watchdog retries.
     2. The core was configured from `session.sampleRate` while the tap
        delivers at the INPUT NODE's rate. On an iPad those can differ (the
        hardware is 48 kHz; the session read-back can lag a preferred-rate
        change), and every weighting filter, FFT bin and pitch then reads at
        the wrong rate. The core now runs at the rate the tap actually delivers.
     */
    guard format.sampleRate > 0, format.channelCount > 0 else {
      throw NSError(domain: "ApeDsp", code: 2, userInfo: [
        NSLocalizedDescriptionKey:
          "the microphone reported no usable input (\(Int(format.sampleRate)) Hz, \(format.channelCount) ch)",
      ])
    }
    sampleRate = format.sampleRate
    // Engine build: weighting/FFT/pitch must run at the ACTUAL capture rate —
    // the tap's format, not the session's request or read-back (tech spec §2.1).
    core.configureSampleRate(sampleRate)
    // Tap: copy/mix into the ring. Nothing else on the RT thread.
    input.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, _ in
      guard let self, let channels = buffer.floatChannelData else { return }
      let nch = Int(buffer.format.channelCount)
      let frames = Int(buffer.frameLength)
      // UnsafePointer<UnsafeMutablePointer<Float>> → const float* const*
      channels.withMemoryRebound(to: UnsafePointer<Float>?.self, capacity: nch) { rebound in
        self.core.writeChannels(rebound, channelCount: Int32(nch), frameCount: frames)
      }
    }
    // Set AFTER the tap is actually installed, so a failure above can never
    // leave us believing there is a tap to remove.
    tapInstalled = true

    engine.prepare()
    try engine.start()

    self.engine = engine
    core.reset()
    core.start()
    running = true
    interrupted = false
    stopReason = ""
    logEvent("capture STARTED (\(routeName), \(Int(sampleRate)) Hz)")
  }

  private func stopCapture(reason: String) {
    guard running || engine != nil else { return }
    stopReason = reason
    logEvent("capture STOPPED (\(reason))")
    /**
     ⛔ ORDER MATTERS: STOP THE ENGINE BEFORE TOUCHING `inputNode`.

     CRASH, Sentry APE-STUDIO-T (fatal, iPad Pro 12.9" 5th gen, iOS 26.6.1,
     build 1.0.0+27): EXC_BAD_ACCESS / KERN_INVALID_ADDRESS at 0xbb inside
     AVAudioEngineImpl::UpdateInputNode, called from this line.

     The breadcrumbs say what happened: the user opened ToolsHub, rotated to
     landscape, and BACKGROUNDED the app — the crash landed eight minutes later
     with `In Foreground: false`, on thread #24, from the `js-stop` path
     (definition line 74) which Expo dispatches onto a background queue.

     `engine.inputNode` is NOT a passive property read. AVAudioEngine builds and
     RECONFIGURES the input node when you touch it, so reading it after the OS
     has torn the audio session down behind a backgrounded app sends the engine
     looking at input hardware that is no longer attached — and it dereferences
     a garbage pointer before any Swift error can be thrown. `try?` cannot catch
     this; it is a native SIGSEGV.

     So: stop the engine first, which quiesces it, and only then remove the tap
     — and only if we actually installed one. `tapInstalled` exists because
     removing a tap that was never added also has to go through `inputNode`,
     which is the very access being guarded against.

     ⚠️ NATIVE CHANGE — this ships in a BUILD, not an over-the-air update, and
     it is NOT device-tested (reproducing it needs an iPad, a live capture and a
     background transition). The ordering is the documented-safe one and the
     guard can only skip work, but it wants a device pass before it is trusted.

     ⛔ 2026-10-08 (native-ios-fixes): STOP NEVER TOUCHES `inputNode` AT ALL.
     The route check above was still a race — a route can vanish between the
     check and the access, and a route can EXIST while the session behind it
     has been reset (media services reset, a long suspension). There is no
     reason to remove the tap: every capture builds a NEW AVAudioEngine, and
     releasing the stopped engine releases its tap with it. So stop quiesces
     the engine (no more tap callbacks) and lets it go — the input node is
     never asked for on the way out.
     */
    if stopping { return }  // re-entrant call (interruption during a stop)
    stopping = true
    defer { stopping = false }
    if let engine = engine, engine.isRunning { engine.stop() }
    tapInstalled = false
    engine = nil
    core.stop()
    running = false
    try? AVAudioSession.sharedInstance().setActive(false, options: [.notifyOthersOnDeactivation])
  }

  private var stopping = false

  /**
   iPad MIC "BARELY REGISTERS" (owner 2026-10-09, next-build queue; engine 10).
   An iPad's built-in mic port carries several DATA SOURCES (the separate
   capsules — front, top, back…) and iOS may hand capture one that faces away
   from the user, or a beam-formed (cardioid) pattern, so a meter on the iPad
   read far lower than the same sound on an iPhone. On an iPad, while the
   BUILT-IN mic is the route, prefer its FRONT (else TOP, else any) data source
   with the OMNIDIRECTIONAL pattern — one plain capsule, the most measurement-
   like choice. Measurement mode is untouched (it is the session's mode; a data
   source is a choice within the port).

   Never throws and never blocks a start: an iPhone (one choice), an external
   or headset mic, a model that lists no data sources, or a refusal from iOS
   all leave capture exactly as before. Called on main from startCapture,
   before the engine exists — it never touches `inputNode`. When the choice is
   already in place it does nothing, so a capture restart can't loop on it.
   */
  private func preferIPadOmniMic(_ session: AVAudioSession) {
    // The hardware model id (uname) — not UIDevice, which is main-actor UI API.
    guard apeDeviceModel.hasPrefix("iPad") else { return }
    guard let current = session.currentRoute.inputs.first, current.portType == .builtInMic else { return }
    guard let builtIn = session.availableInputs?.first(where: { $0.portType == .builtInMic }),
          let sources = builtIn.dataSources, !sources.isEmpty else { return }
    let omni = AVAudioSession.PolarPattern.omnidirectional
    let hasOmni: (AVAudioSessionDataSourceDescription) -> Bool = {
      $0.supportedPolarPatterns?.contains(omni) ?? false
    }
    // Explicitly typed (pre-build audit 2026-10-24): an optional compared to an
    // implicit member inside chained `+` can stall Swift's type checker.
    let front: [AVAudioSessionDataSourceDescription] = sources.filter { $0.orientation == AVAudioSession.Orientation.front }
    let top: [AVAudioSessionDataSourceDescription] = sources.filter { $0.orientation == AVAudioSession.Orientation.top }
    let ranked: [AVAudioSessionDataSourceDescription] = front + top + sources
    guard let pick = ranked.first(where: hasOmni) else {
      logEvent("iPad mic: no omni data source — left as is")
      return
    }
    let alreadySelected = builtIn.selectedDataSource?.dataSourceID == pick.dataSourceID
      && pick.selectedPolarPattern == omni
    if alreadySelected { return }
    do {
      try pick.setPreferredPolarPattern(omni)
      try builtIn.setPreferredDataSource(pick)
      logEvent("iPad mic: \(pick.dataSourceName) · omni")
    } catch {
      logEvent("iPad mic: data source not set (\(error.localizedDescription))")
    }
  }

  /**
   ⛔ ENGINE CONFIGURATION CHANGE (next-build queue item 8; engine 10).
   AVAudioEngine STOPS ITSELF when the hardware's sample rate or channel count
   changes under it, and posts AVAudioEngineConfigurationChange — with or
   without a route-change notification. Before this observer existed the
   output graph simply went silent (a dead tone while the screen read RUN) and
   the mic tap stopped until the 2 s stall watchdog noticed (a flat meter).

   Both handlers run on MAIN (the observer's queue), like every other engine
   start/stop in this file, and both throw the stopped engine away and build a
   new one — a self-stopped engine is never restarted in place and its
   `inputNode` is never asked for (the stopCapture rule above).
   */
  private var lastConfigRestartAt: Date?
  /// Same once-a-second guard for the OUTPUT rebuild (pre-build audit
  /// 2026-10-24): a rebuilt graph that immediately posts another change must
  /// not rebuild in a loop on main — it falls through to stop + onOutputLost.
  private var lastOutConfigRestartAt: Date?

  private func handleCaptureConfigChange() {
    logEvent("engine config CHANGED (capture)")
    guard running, !restarting, !inBackground else { return }
    // A rebuilt engine that changes the configuration AGAIN must not spin a
    // restart loop: within 1 s of the last one, leave it to the stall
    // watchdog (it restarts a dead tap within ~2 s).
    if let last = lastConfigRestartAt, Date().timeIntervalSince(last) < 1.0 {
      logEvent("config restart skipped (<1 s) — watchdog recovers")
      return
    }
    lastConfigRestartAt = Date()
    // The same path as the route restart: full stop, fresh engine at the NEW
    // format, fresh meters; retry once after 0.4 s.
    restarting = true
    stopCapture(reason: "config-change")
    do {
      try startCapture()
      lastError = ""
      restarting = false
    } catch {
      lastError = "config restart: \(error.localizedDescription)"
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
        do {
          try self.startCapture()
          self.lastError = ""
        } catch {
          self.lastError = "config restart retry: \(error.localizedDescription)"
        }
        self.restarting = false
      }
    }
  }

  private func handleOutputConfigChange() {
    logEvent("engine config CHANGED (output)")
    // The graph stopped itself: release it (stop() on a stopped engine is a
    // no-op; never reuse its nodes). The next start, or the rebuild below,
    // makes a fresh one at the new format.
    if let e = outEngine, e.isRunning { e.stop() }
    outEngine = nil
    outNode = nil
    guard core.anyOutputRunning() else { return }
    let tooSoon = lastOutConfigRestartAt.map { Date().timeIntervalSince($0) < 1.0 } ?? false
    if !inBackground && !tooSoon {
      lastOutConfigRestartAt = Date()
      do {
        try startGeneratorOutput()
        logEvent("generator output RESTARTED (config change)")
        return
      } catch {
        lastError = "output config restart: \(error.localizedDescription)"
      }
    }
    // Could not rebuild (or the app is in the background): stop every voice so
    // no screen reads RUN over silence, and tell JS (each screen → STOPPED).
    core.genStop()
    core.binStop()
    core.modStop()
    logEvent("output LOST (config change) — voices stopped")
    sendEvent("onOutputLost", ["reason": "config-change"])
  }

  /// The AVAudio objects are DEAD (media services were reset, Apple: "all
  /// AVAudio objects must be recreated"): drop every reference WITHOUT calling
  /// into any of them — even engine.stop() on a reset engine is undefined.
  /// Capture reopens through the watchdog when the user still wants it; output
  /// voices are told to JS as lost so each screen shows STOPPED.
  private func dropAudioObjectsAfterReset() {
    let hadOutput = core.anyOutputRunning()
    logEvent("media services RESET — audio objects dropped")
    engine = nil
    tapInstalled = false
    running = false
    stopReason = "media-services-reset"
    core.stop()
    core.genStop()
    core.binStop()
    core.modStop()
    outEngine = nil
    outNode = nil
    refreshOutputLatency()  // no graph → -1, without touching the session
    if hadOutput { sendEvent("onOutputLost", ["reason": "media-services-reset"]) }
  }

  private func refreshRouteInfo() {
    let session = AVAudioSession.sharedInstance()
    sampleRate = session.sampleRate
    bufferDuration = session.ioBufferDuration
    // VERIFY measurement mode was honored (tech spec §2.1) — do not trust the request.
    measurementMode = session.mode == .measurement
    let inputs = session.currentRoute.inputs
    inputPortType = inputs.first?.portType.rawValue ?? "none"
    routeName = inputs.first?.portName ?? "no input"
    inputUID = inputs.first?.uid
    // Never accept Bluetooth INPUT routes (HFP band-limits/compresses).
    let btTypes: [AVAudioSession.Port] = [.bluetoothHFP, .bluetoothLE, .bluetoothA2DP]
    bluetoothInput = inputs.contains { btTypes.contains($0.portType) }
    refreshOutputRouteAndHpf()
  }

  /// Detect the OUTPUT route and drive the route-aware speaker-safety HPF: the
  /// built-in speaker gets the protective high-pass (its micro-driver can't
  /// reproduce lows and over-excurses); every other output (headphones, BT,
  /// line-out) reproduces lows fine and gets full range (cutoff 0 = bypass).
  private func refreshOutputRouteAndHpf() {
    let outs = AVAudioSession.sharedInstance().currentRoute.outputs
    outputRoute = outs.first?.portType.rawValue ?? "unknown"
    let isSpeaker = outputRoute == AVAudioSession.Port.builtInSpeaker.rawValue
    core.genSetHpf(isSpeaker ? speakerHpfHz : 0.0)
    // The output latency follows the route (speaker → Bluetooth adds 100-300 ms).
    refreshOutputLatency()
  }

  /// OUTPUT LATENCY read (engine 12, must-do D85 (a)) — MAIN queue only. While
  /// the output graph runs: AVAudioSession.outputLatency (the route's hardware
  /// latency, Bluetooth included) + ioBufferDuration (the one IO buffer a
  /// rendered sample waits in before the hardware takes it). Else -1. Never
  /// touches the session when no graph runs (a media-services reset drops it).
  private func refreshOutputLatency() {
    var ms = -1.0
    if let e = outEngine, e.isRunning {
      let s = AVAudioSession.sharedInstance()
      let sec = s.outputLatency + s.ioBufferDuration
      if sec.isFinite, sec >= 0 { ms = sec * 1000.0 }
    }
    outLatencyLock.lock()
    outLatencyMsCache = ms
    outLatencyLock.unlock()
  }

  // MARK: - Clip source (engine 13, build must-do D16 / A15)

  /// apedsp::genclip::kMaxSeconds — keep in lockstep with Clip.hpp.
  private static let clipMaxSeconds = 60.0

  private func clipError(_ code: String, _ message: String) -> [String: Any] {
    return ["ok": false, "error": code, "message": message]
  }

  /// Decode one LOCAL audio file (lab-audio AAC/M4A, or WAV) with AVAudioFile —
  /// float32, deinterleaved, at the file's own rate (AVAudioFile applies the
  /// AAC priming/remainder trim from the file itself) — and hand it to the core.
  /// Background queue only (the AsyncFunction's); never main, never render.
  private func decodeAndLoadClip(uri: String) -> [String: Any] {
    let url: URL
    if uri.hasPrefix("/") {
      url = URL(fileURLWithPath: uri)
    } else if let u = URL(string: uri), u.isFileURL {
      url = u
    } else {
      return clipError("unsupported", "Only a local file can be loaded")
    }
    guard FileManager.default.fileExists(atPath: url.path) else {
      return clipError("not_found", "No file at that path")
    }
    let file: AVAudioFile
    do {
      file = try AVAudioFile(forReading: url, commonFormat: .pcmFormatFloat32, interleaved: false)
    } catch {
      return clipError("decode", "Not a readable audio file: \(error.localizedDescription)")
    }
    let fmt = file.processingFormat
    let rate = fmt.sampleRate
    let length = file.length
    if length <= 0 { return clipError("empty", "No audio in the file") }
    if Double(length) > rate * Self.clipMaxSeconds { return clipError("too_long", "Longer than 60 s") }
    guard fmt.channelCount >= 1,
          let buf = AVAudioPCMBuffer(pcmFormat: fmt, frameCapacity: AVAudioFrameCount(length)) else {
      return clipError("decode", "Could not allocate the clip buffer")
    }
    do {
      try file.read(into: buf)
    } catch {
      return clipError("decode", "Could not decode the file: \(error.localizedDescription)")
    }
    let frames = buf.frameLength
    guard frames > 0, let ch = buf.floatChannelData else {
      return clipError("empty", "No audio in the file")
    }
    let stereo = fmt.channelCount >= 2
    // Mono, or the first two channels (the core plays at most stereo).
    let left = UnsafePointer<Float>(ch[0])
    let right: UnsafePointer<Float>? = stereo ? UnsafePointer<Float>(ch[1]) : nil
    let status = core.genLoadClipLeft(left, right: right, frames: frames, sampleRate: rate)
    switch status {
    case 0:
      return ["ok": true, "frames": Double(frames), "sampleRate": rate, "channels": stereo ? 2 : 1]
    case 1: return clipError("empty", "The engine refused the clip (empty)")
    case 2: return clipError("bad_rate", "The engine refused the clip (sample rate)")
    case 3: return clipError("too_long", "Longer than 60 s")
    default: return clipError("decode", "The engine refused the clip (\(status))")
    }
  }

  // MARK: - Recovery watchdog (Booth 2026-07-09, Spike-0 field finding)
  // iOS did NOT deliver interruption notifications when a phone call seized
  // the mic (observed on-device: route flapped to uid=nil, no BEGAN event,
  // capture silently stalled). Notifications are therefore advisory only —
  // this 2 s loop works toward the USER'S intent (`desiredRunning`): a stalled
  // session is torn down and restarted; a dead session is restarted as soon as
  // an input route exists again (e.g. the call ended). Failed attempts retry
  // on the next tick and are logged honestly.

  private func startWatchdog() {
    stopWatchdog()
    let t = DispatchSource.makeTimerSource(queue: .main)
    t.schedule(deadline: .now() + 2, repeating: 2)
    t.setEventHandler { [weak self] in
      // Never in the background (APE-STUDIO-T): nothing is restarted behind a
      // suspended app; the first tick after the return reopens capture.
      guard let self, self.desiredRunning, !self.restarting, !self.interrupted, !self.inBackground else { return }
      if self.running {
        let stalled = (self.core.frame()["captureStalled"] as? Bool) ?? false
        guard stalled else { return }
        self.logEvent("watchdog: capture stalled — restarting")
        self.stopCapture(reason: "watchdog-stall")
      }
      guard !AVAudioSession.sharedInstance().currentRoute.inputs.isEmpty else {
        self.logEvent("watchdog: no input route — waiting")
        return
      }
      do {
        try self.startCapture()
        self.lastError = ""
      } catch {
        self.lastError = "watchdog restart: \(error.localizedDescription)"
        self.logEvent("watchdog: restart failed — retrying")
      }
    }
    t.resume()
    watchdog = t
  }

  private func stopWatchdog() {
    watchdog?.cancel()
    watchdog = nil
  }

  // MARK: - Route changes + interruptions (tech spec §2.1/§6)
  // Block-based observers (Expo's Module base is not guaranteed NSObject, so
  // no #selector targets). Delivered on the main queue.

  private func observeNotifications() {
    let nc = NotificationCenter.default
    // ⛔ APP LIFECYCLE (Sentry APE-STUDIO-T, 2026-10-08). Capture is closed the
    // moment the app is backgrounded — here, natively, on main, before iOS
    // suspends us — instead of whenever a JS timer next gets to run (that was
    // eight minutes later, against a session iOS had already torn down).
    // `desiredRunning` is kept, so the watchdog reopens capture on return.
    observers.append(
      nc.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) {
        [weak self] _ in
        guard let self else { return }
        self.inBackground = true
        if self.running || self.engine != nil { self.stopCapture(reason: "background") }
      })
    observers.append(
      nc.addObserver(forName: UIApplication.willEnterForegroundNotification, object: nil, queue: .main) {
        [weak self] _ in
        self?.inBackground = false
      })
    // Media services reset: every AVAudio object is invalid — drop them all
    // without calling into any (APE-STUDIO-T sweep).
    observers.append(
      nc.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: .main) {
        [weak self] _ in
        self?.dropAudioObjectsAfterReset()
      })
    // Engine configuration change (engine 10) — see handleCaptureConfigChange.
    // object: nil, then matched by IDENTITY: other modules run their own
    // AVAudioEngines (dictation), and their changes are not ours to act on.
    // queue: .main — AVFoundation posts this on an internal thread.
    observers.append(
      nc.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: .main) {
        [weak self] note in
        guard let self, let changed = note.object as? AVAudioEngine else { return }
        if let cap = self.engine, changed === cap {
          self.handleCaptureConfigChange()
        } else if let out = self.outEngine, changed === out {
          self.handleOutputConfigChange()
        }
      })
    observers.append(
      nc.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) {
        [weak self] note in
        guard let self else { return }
        // Re-evaluate the OUTPUT route on EVERY route change — the generator can
        // be running without capture (the labs play tones with no mic), so the
        // speaker-safety HPF must follow speaker↔headphone transitions even when
        // the capture-restart path below is skipped.
        self.refreshOutputRouteAndHpf()
        // A PRIVATE output (headphones / BT / USB / line) went away while a voice
        // played: iOS would carry the tone on through the loudspeaker at the same
        // level. Stop every voice HERE (no JS round trip), then tell JS.
        let lostRaw = (note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt) ?? 0
        if AVAudioSession.RouteChangeReason(rawValue: lostRaw) == .oldDeviceUnavailable,
           self.core.anyOutputRunning(),
           let prev = note.userInfo?[AVAudioSessionRouteChangePreviousRouteKey] as? AVAudioSessionRouteDescription,
           prev.outputs.contains(where: { $0.portType != .builtInSpeaker && $0.portType != .builtInReceiver }) {
          self.core.genStop()
          self.core.binStop()
          self.core.modStop()
          self.teardownOutputIfIdle()
          self.logEvent("output route LOST — voices stopped")
          self.sendEvent("onOutputLost", ["reason": "device-removed"])
        }
        guard self.running, !self.restarting else { return }
        // iOS fires a route-change for OUR OWN session configuration
        // (.categoryChange/.override) the moment capture starts — reacting to
        // those tears down a healthy session (Spike-0 field bug: running=false,
        // sequence=0 right after start). Only restart when a DEVICE actually
        // changed, and only if the input route really differs.
        let reasonRaw = (note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt) ?? 0
        let reason = AVAudioSession.RouteChangeReason(rawValue: reasonRaw) ?? .unknown
        let newUID = AVAudioSession.sharedInstance().currentRoute.inputs.first?.uid
        self.logEvent("routeChange reason=\(reasonRaw) uid=\(newUID ?? "nil")")
        let deviceReasons: [AVAudioSession.RouteChangeReason] = [
          .newDeviceAvailable, .oldDeviceUnavailable, .routeConfigurationChange,
        ]
        guard deviceReasons.contains(reason) else { return }
        guard newUID != self.inputUID else { return }

        // Full restart: new format, fresh meters (stale EMAs must not bleed
        // across routes — tech spec §6). Retry once — rapid route churn can
        // make the first activation attempt fail transiently.
        self.restarting = true
        self.stopCapture(reason: "route-change")
        do {
          try self.startCapture()
          self.restarting = false
        } catch {
          self.lastError = "route restart: \(error.localizedDescription)"
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            do {
              try self.startCapture()
              self.lastError = ""
            } catch {
              self.lastError = "route restart retry: \(error.localizedDescription)"
            }
            self.restarting = false
          }
        }
      })
    observers.append(
      nc.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) {
        [weak self] note in
        guard let self,
              let info = note.userInfo,
              let typeRaw = info[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: typeRaw)
        else { return }
        switch type {
        case .began:
          self.logEvent("interruption BEGAN")
          if self.running {
            self.interrupted = true
            self.stopCapture(reason: "interruption")
          }
        case .ended:
          let optsRaw = (info[AVAudioSessionInterruptionOptionKey] as? UInt) ?? 0
          let opts = AVAudioSession.InterruptionOptions(rawValue: optsRaw)
          self.logEvent("interruption ENDED shouldResume=\(opts.contains(.shouldResume))")
          if self.interrupted && !opts.contains(.shouldResume) {
            // Apple explicitly says don't auto-resume — respect it: this ends
            // the user's session (they restart manually). Otherwise the
            // watchdog resumes toward desiredRunning on its next tick.
            self.desiredRunning = false
          }
          self.interrupted = false
        @unknown default:
          break
        }
      })
  }
}
