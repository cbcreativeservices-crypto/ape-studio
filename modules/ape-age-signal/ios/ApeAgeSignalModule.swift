// ape-age-signal — Expo Module (Swift): Apple's Declared Age Range for the
// Texas SB 2420 age gates (owner go 2026-11-27, build 1.0.1).
//
// Docs (read 2026-11-27):
//   https://developer.apple.com/documentation/declaredagerange/agerangeservice
//   https://developer.apple.com/documentation/declaredagerange/agerangeservice/iseligibleforagefeatures
//   https://developer.apple.com/support/age-assurance
//
// FLOW
//   1. iOS < 26.2, or an SDK without DeclaredAgeRange  → kind "unsupported".
//   2. isEligibleForAgeFeatures == false (age assurance does not apply to
//      this person: not a covered region / account)   → kind "ineligible".
//      No sheet is shown to anyone outside a covered region.
//   3. requestAgeRange(ageGates: 13, 18, in: vc):
//        .sharing(range)   → kind "sharing" + lowerBound / upperBound
//        .declinedSharing  → kind "declined"
//        throws            → kind "error" + the error case's NAME
//                            (notAvailable, invalidRequest, and on iOS 27
//                            declinedOnboarding, invalidAccount, network).
//      The error is read by name so cases newer than the build SDK still
//      compile and still reach JS (they all map to 'unknown' there).
//
// Only the two bounds leave this file. The declaration method, parental
// controls and everything else are never read. Nothing is stored or sent:
// the JS side keeps the band in memory for the session (storeAge.ts).
//
// The entitlement com.apple.developer.declared-age-range is added by
// plugins/withDeclaredAgeRange.js. DeclaredAgeRange and PermissionKit are weak
// linked (podspec), so the app still launches on iOS 15–25.
//
// SIGNIFICANT CHANGE (owner go 2026-11-28). Docs (read 2026-11-28):
//   https://developer.apple.com/documentation/declaredagerange/agerangeservice/requiredregulatoryfeatures
//   https://developer.apple.com/documentation/declaredagerange/agerangeservice/regulatoryfeature
//   https://developer.apple.com/documentation/declaredagerange/agerangeservice/showsignificantupdateacknowledgment(in:updatedescription:)
//   https://developer.apple.com/documentation/permissionkit/significantappupdatetopic
//   https://developer.apple.com/documentation/permissionkit/askcenter
//   https://developer.apple.com/news/?id=2ezb6jhj
//   significantChangeState()  (iOS 26.4+): requiredRegulatoryFeatures →
//     consentRequired (.significantAppChangeRequiresParentalConsent),
//     adultNotice (.significantAppChangeRequiresAdultNotification), and the
//     parents' answers heard this session from
//     AskCenter.shared.responses(for: SignificantAppUpdateTopic.self), keyed by
//     the topic's description (approval / denial). Older iOS → "unsupported".
//   askSignificantChange(description)  (iOS 26.2+): AskCenter.shared.ask(
//     PermissionQuestion(significantAppUpdateTopic: SignificantAppUpdateTopic(
//     description:)), in: vc). The system sheet lets the teen send the
//     request to a parent → "sent", or "error" + the error's name.
//   acknowledgeSignificantChange(description)  (iOS 26.4+): the system
//     acknowledgement sheet, for a person whose features include
//     .significantAppChangeRequiresAdultNotification → "acknowledged".
//   The answers live in this module's memory only, for the app session.
import ExpoModulesCore
import UIKit
#if canImport(DeclaredAgeRange)
import DeclaredAgeRange
#endif
#if canImport(PermissionKit)
import PermissionKit
#endif

public class ApeAgeSignalModule: Module {
  /// Parents' answers heard this session: topic description → "approval" |
  /// "denial". Main actor only. Never stored, never sent.
  private var consentAnswers: [String: String] = [:]
  private var listening = false

  public func definition() -> ModuleDefinition {
    Name("ApeAgeSignal")

    Function("moduleVersion") { () -> Int in 2 }

    AsyncFunction("significantChangeState") { (promise: Promise) in
      Task { @MainActor in
        promise.resolve(await self.changeState())
      }
    }

    AsyncFunction("askSignificantChange") { (description: String, promise: Promise) in
      Task { @MainActor in
        promise.resolve(await self.askParent(description))
      }
    }

    AsyncFunction("acknowledgeSignificantChange") { (description: String, promise: Promise) in
      Task { @MainActor in
        promise.resolve(await self.acknowledge(description))
      }
    }

    // Resolves, never rejects: every failure is a raw answer JS maps to
    // 'unknown'. The system sheet needs the main thread.
    AsyncFunction("requestAgeSignal") { (promise: Promise) in
      Task { @MainActor in
        let out = await self.ask()
        promise.resolve(out)
      }
    }
  }

  private static func answer(_ kind: String, _ extra: [String: Any] = [:]) -> [String: Any] {
    var out: [String: Any] = ["platform": "ios", "kind": kind]
    for (k, v) in extra { out[k] = v }
    return out
  }

  @MainActor
  private func ask() async -> [String: Any] {
    #if canImport(DeclaredAgeRange)
    if #available(iOS 26.2, *) {
      do {
        let eligible = try await AgeRangeService.shared.isEligibleForAgeFeatures
        if !eligible { return Self.answer("ineligible") }
      } catch let e as AgeRangeService.Error {
        return Self.answer("error", ["error": String(describing: e)])
      } catch {
        return Self.answer("error", ["error": "other"])
      }

      guard let vc = appContext?.utilities?.currentViewController() else {
        return Self.answer("error", ["error": "noViewController"])
      }

      do {
        let response = try await AgeRangeService.shared.requestAgeRange(ageGates: 13, 18, in: vc)
        switch response {
        case .sharing(let range):
          var bounds: [String: Any] = [:]
          if let lo = range.lowerBound { bounds["lowerBound"] = lo }
          if let hi = range.upperBound { bounds["upperBound"] = hi }
          return Self.answer("sharing", bounds)
        case .declinedSharing:
          return Self.answer("declined")
        @unknown default:
          return Self.answer("error", ["error": "unknownResponse"])
        }
      } catch let e as AgeRangeService.Error {
        return Self.answer("error", ["error": String(describing: e)])
      } catch {
        return Self.answer("error", ["error": "other"])
      }
    }
    #endif
    return Self.answer("unsupported")
  }

  // ── Significant change ────────────────────────────────────────────────

  @MainActor
  private func changeState() async -> [String: Any] {
    #if canImport(DeclaredAgeRange) && canImport(PermissionKit)
    if #available(iOS 26.4, *) {
      let features: Set<AgeRangeService.RegulatoryFeature>
      do {
        features = try await AgeRangeService.shared.requiredRegulatoryFeatures
      } catch let e as AgeRangeService.Error {
        return Self.answer("error", ["error": String(describing: e)])
      } catch {
        return Self.answer("error", ["error": "other"])
      }
      listenForAnswers()
      var responses: [[String: Any]] = []
      for (d, a) in consentAnswers { responses.append(["description": d, "answer": a]) }
      return Self.answer("state", [
        "consentRequired": features.contains(.significantAppChangeRequiresParentalConsent),
        "adultNotice": features.contains(.significantAppChangeRequiresAdultNotification),
        "responses": responses,
      ])
    }
    #endif
    return Self.answer("unsupported")
  }

  /// Registers the topic once per session; each parent's answer is kept in
  /// memory under the description the request was sent with.
  @MainActor
  private func listenForAnswers() {
    #if canImport(PermissionKit)
    if #available(iOS 26.2, *) {
      if listening { return }
      listening = true
      Task { @MainActor in
        for await response in AskCenter.shared.responses(for: SignificantAppUpdateTopic.self) {
          let d = response.question.topic.description
          switch response.choice.answer {
          case .approval: self.consentAnswers[d] = "approval"
          case .denial: self.consentAnswers[d] = "denial"
          @unknown default: break
          }
        }
      }
    }
    #endif
  }

  @MainActor
  private func askParent(_ description: String) async -> [String: Any] {
    #if canImport(PermissionKit)
    if #available(iOS 26.2, *) {
      guard let vc = appContext?.utilities?.currentViewController() else {
        return Self.answer("error", ["error": "noViewController"])
      }
      listenForAnswers()
      do {
        let question = PermissionQuestion<SignificantAppUpdateTopic>(
          significantAppUpdateTopic: SignificantAppUpdateTopic(description: description)
        )
        try await AskCenter.shared.ask(question, in: vc)
        return Self.answer("sent")
      } catch {
        return Self.answer("error", ["error": String(describing: error)])
      }
    }
    #endif
    return Self.answer("unsupported")
  }

  @MainActor
  private func acknowledge(_ description: String) async -> [String: Any] {
    #if canImport(DeclaredAgeRange)
    if #available(iOS 26.4, *) {
      guard let scene = appContext?.utilities?.currentViewController()?.view.window?.windowScene else {
        return Self.answer("error", ["error": "noWindowScene"])
      }
      do {
        try await AgeRangeService.shared.showSignificantUpdateAcknowledgment(in: scene, updateDescription: description)
        return Self.answer("acknowledged")
      } catch {
        return Self.answer("error", ["error": String(describing: error)])
      }
    }
    #endif
    return Self.answer("unsupported")
  }
}
