package expo.modules.restalarm

import android.content.Context
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import org.json.JSONObject

data class RestAlert(
  @Field val at: Double = 0.0,
  @Field val title: String = "",
  @Field val body: String = "",
  @Field val url: String = "",
  @Field val pattern: List<Int> = emptyList()
) : Record

class RestAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("RestAlarm")

    Events(REST_CHANGE)

    OnCreate { open = this@RestAlarmModule }

    Function("prepare") { channelName: String ->
      RestAlarm.createChannel(context, channelName)
    }

    Function("schedule") { warn: RestAlert?, end: RestAlert ->
      RestAlarm.cancel(context)
      warn?.let { RestAlarm.schedule(context, RestAlarm.WARN, it) }
      RestAlarm.schedule(context, RestAlarm.END, end)
    }

    Function("start") { rest: String ->
      RestNow.start(context, rest)
    }

    Function("outing") { live: String ->
      LiveNotice.outing(context, JSONObject(live))
    }

    Function("outingEnded") { OutingNow.clear(context) }

    Function("announce") { channelName: String, alert: RestAlert ->
      RestAlarm.announce(context, channelName, alert)
    }

    Function("buzz") { pattern: List<Int> ->
      RestAlarm.vibrate(context, pattern.map { it.toLong() }.toLongArray())
      Unit
    }

    AsyncFunction("say") { text: String, language: String, promise: Promise ->
      Voice.say(context, text, language) { promise.resolve(it) }
    }

    Function("cancel") {
      RestAlarm.cancel(context)
    }

    OnDestroy {
      if (open === this@RestAlarmModule) open = null
      appContext.reactContext?.applicationContext?.let(Voice::close)
    }
  }

  companion object {
    private const val REST_CHANGE = "onRestChange"
    private var open: RestAlarmModule? = null

    /** Se cambió desde el widget: si la app sigue viva, que lo sepa. Con `endsAt` en 0, se saltó. */
    fun tell(endsAt: Long, durationSec: Int) {
      open?.sendEvent(REST_CHANGE, mapOf("endsAt" to endsAt.toDouble(), "durationSec" to durationSec))
    }
  }
}
