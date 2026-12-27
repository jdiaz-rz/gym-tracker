package expo.modules.restalarm

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

/** Dice frases cortas con la voz que trae el celular. Mientras habla, baja la música y después la deja como estaba. */
internal object Voice {
  private class Phrase(val text: String, val language: String, val done: (Boolean) -> Unit)

  // Todo pasa por el hilo principal, así que las frases no se cruzan.
  private val main = Handler(Looper.getMainLooper())
  private var engine: TextToSpeech? = null
  private var ready = false
  private val waiting = mutableListOf<Phrase>()
  private var speaking = 0
  private var count = 0
  private var focus: AudioFocusRequest? = null

  private val audio = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
    .build()

  /** `done` recibe si el celular pudo decirla: puede no tener una voz en ese idioma. */
  fun say(context: Context, text: String, language: String, done: (Boolean) -> Unit) {
    main.post {
      waiting.add(Phrase(text, language, done))
      when {
        ready -> speakWaiting(context)
        engine == null -> engine = TextToSpeech(context) { status -> main.post { started(context, status) } }
      }
    }
  }

  fun close(context: Context) {
    main.post {
      engine?.shutdown()
      fail()
      speaking = 0
      release(context)
    }
  }

  private fun started(context: Context, status: Int) {
    val tts = engine ?: return
    if (status != TextToSpeech.SUCCESS) {
      tts.shutdown()
      return fail()
    }
    tts.setAudioAttributes(audio)
    tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
      override fun onStart(id: String?) {}
      override fun onDone(id: String?) = ended(context)
      override fun onStop(id: String?, interrupted: Boolean) = ended(context)
      @Deprecated("Deprecated in Java")
      override fun onError(id: String?) = ended(context)
      override fun onError(id: String?, code: Int) = ended(context)
    })
    ready = true
    speakWaiting(context)
  }

  /** Sin motor de voz: la próxima frase lo intenta otra vez. */
  private fun fail() {
    engine = null
    ready = false
    val lost = waiting.toList()
    waiting.clear()
    lost.forEach { it.done(false) }
  }

  private fun speakWaiting(context: Context) {
    val tts = engine ?: return
    val phrases = waiting.toList()
    waiting.clear()
    for (phrase in phrases) {
      // Con el acento del celular si habla ese idioma.
      val locale = Locale.getDefault().takeIf { it.language == phrase.language } ?: Locale.forLanguageTag(phrase.language)
      val spoken = tts.setLanguage(locale) >= TextToSpeech.LANG_AVAILABLE &&
        tts.speak(phrase.text, TextToSpeech.QUEUE_ADD, null, "fortka-${count++}") == TextToSpeech.SUCCESS
      if (spoken && speaking++ == 0) duck(context)
      phrase.done(spoken)
    }
  }

  private fun ended(context: Context) {
    main.post {
      if (speaking > 0 && --speaking == 0) release(context)
    }
  }

  private fun duck(context: Context) {
    val manager = context.getSystemService(AudioManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
        .setAudioAttributes(audio)
        .build()
      focus = request
      manager.requestAudioFocus(request)
    } else {
      @Suppress("DEPRECATION")
      manager.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
    }
  }

  private fun release(context: Context) {
    val manager = context.getSystemService(AudioManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      focus?.let(manager::abandonAudioFocusRequest)
      focus = null
    } else {
      @Suppress("DEPRECATION")
      manager.abandonAudioFocus(null)
    }
  }
}
