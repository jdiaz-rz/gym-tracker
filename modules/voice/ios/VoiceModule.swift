import AVFoundation
import ExpoModulesCore
import os

/// Los avisos de una salida en voz alta, también con la pantalla apagada (por eso `audio` en `UIBackgroundModes`).
public class VoiceModule: Module {
  private let speaker = Speaker()

  public func definition() -> ModuleDefinition {
    Name("GymVoice")

    AsyncFunction("say") { (text: String, language: String, wait: Double) -> Bool in
      self.speaker.say(text, language: language, wait: wait)
    }.runOnQueue(.main)
  }
}

/// Dice frases cortas, una tras otra. Mientras habla baja la música y después la deja como estaba. Todo va por el hilo principal.
private final class Speaker: NSObject, AVSpeechSynthesizerDelegate {
  private let engine = AVSpeechSynthesizer()
  /// Las frases que faltan por terminar.
  private var left = Set<ObjectIdentifier>()
  /// Sin el texto: solo sirve para saber si habló.
  private let log = Logger(subsystem: "fortka", category: "voz")

  override init() {
    super.init()
    engine.delegate = self
    NotificationCenter.default.addObserver(
      self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
  }

  func say(_ text: String, language: String, wait: Double) -> Bool {
    guard let voice = pickVoice(language) else {
      log.notice("Fortka voz: no hay en \(language, privacy: .public)")
      return false
    }
    let session = AVAudioSession.sharedInstance()
    do {
      // Como la de un mapa: suena aunque el iPhone esté en silencio, y se puede activar por fuera porque no corta la música.
      try session.setCategory(
        .playback, mode: .voicePrompt, options: [.duckOthers, .interruptSpokenAudioAndMixWithOthers])
      try session.setActive(true)
    } catch {
      log.notice("Fortka voz: no dejó sonar, \((error as NSError).code, privacy: .public)")
      return false
    }
    let phrase = AVSpeechUtterance(string: text)
    phrase.voice = voice
    phrase.preUtteranceDelay = max(0, wait)
    left.insert(ObjectIdentifier(phrase))
    engine.speak(phrase)
    // Si algo la dejó en pausa, las siguientes se quedarían esperando.
    if engine.isPaused { engine.continueSpeaking() }
    return true
  }

  /// Con el acento del iPhone si habla ese idioma; si no trae ese acento, el de México o el de Estados Unidos.
  private func pickVoice(_ language: String) -> AVSpeechSynthesisVoice? {
    let own = Locale.preferredLanguages.first { $0.hasPrefix(language) }
    for accent in [own, language == "es" ? "es-MX" : "en-US"].compactMap({ $0 }) {
      if let voice = AVSpeechSynthesisVoice(language: accent), voice.language.hasPrefix(language) { return voice }
    }
    return AVSpeechSynthesisVoice.speechVoices().first { $0.language.hasPrefix(language) }
  }

  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didStart utterance: AVSpeechUtterance) {
    log.notice("Fortka voz: empieza en \(utterance.voice?.language ?? "?", privacy: .public)")
  }

  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
    log.notice("Fortka voz: termina")
    ended(utterance)
  }

  func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
    ended(utterance)
  }

  private func ended(_ utterance: AVSpeechUtterance) {
    let id = ObjectIdentifier(utterance)
    DispatchQueue.main.async {
      guard self.left.remove(id) != nil, self.left.isEmpty else { return }
      self.letGo()
    }
  }

  /// Una llamada: lo que faltaba por decir ya no sirve después.
  @objc private func interrupted(_ notice: Notification) {
    guard let raw = notice.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
      AVAudioSession.InterruptionType(rawValue: raw) == .began
    else { return }
    DispatchQueue.main.async {
      guard !self.left.isEmpty else { return }
      self.left.removeAll()
      self.engine.stopSpeaking(at: .immediate)
      self.letGo()
    }
  }

  /// La música vuelve a su volumen.
  private func letGo() {
    do {
      try AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    } catch {
      log.notice("Fortka voz: no soltó el sonido, \((error as NSError).code, privacy: .public)")
    }
  }
}
