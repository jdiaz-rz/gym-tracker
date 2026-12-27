package expo.modules.restalarm

import android.content.Context
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class RestAlert : Record {
  @Field val at: Double = 0.0
  @Field val title: String = ""
  @Field val body: String = ""
  @Field val url: String = ""
  @Field val pattern: List<Int> = emptyList()
}

class RestAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("RestAlarm")

    Function("prepare") { channelName: String ->
      RestAlarm.createChannel(context, channelName)
    }

    Function("schedule") { warn: RestAlert?, end: RestAlert ->
      RestAlarm.cancel(context)
      warn?.let { RestAlarm.schedule(context, RestAlarm.WARN, it) }
      RestAlarm.schedule(context, RestAlarm.END, end)
    }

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
      appContext.reactContext?.applicationContext?.let(Voice::close)
    }
  }
}
