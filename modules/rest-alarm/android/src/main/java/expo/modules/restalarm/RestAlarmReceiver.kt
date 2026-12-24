package expo.modules.restalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Llega a la hora del aviso, aunque la app esté cerrada. */
class RestAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    // Con la app a la vista ya avisan la barra y su propia vibración.
    if (RestAlarm.isInFront()) return
    RestAlarm.vibrate(context, intent.getLongArrayExtra("pattern") ?: LongArray(0))
    RestAlarm.notify(
      context,
      intent.getStringExtra("title").orEmpty(),
      intent.getStringExtra("body").orEmpty(),
      intent.getStringExtra("url").orEmpty()
    )
  }
}
