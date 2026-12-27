package expo.modules.restalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Llega a la hora del aviso, aunque la app esté cerrada. También lo que se toca en el widget mientras se descansa. */
class RestAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      RestNow.SHIFT -> return RestNow.shift(context, intent.getIntExtra(RestNow.BY, 0))
      RestNow.SKIP -> return RestNow.skip(context)
    }
    if (intent.getIntExtra("kind", 0) == RestAlarm.END) RestNow.clear(context)
    // Con la app a la vista ya avisan la barra y su propia vibración.
    val title = intent.getStringExtra("title").orEmpty()
    if (RestAlarm.isInFront() || title.isEmpty()) return
    RestAlarm.ring(context, intent.getLongArrayExtra("pattern") ?: LongArray(0))
    RestAlarm.notify(context, title, intent.getStringExtra("body").orEmpty(), intent.getStringExtra("url").orEmpty())
  }
}
