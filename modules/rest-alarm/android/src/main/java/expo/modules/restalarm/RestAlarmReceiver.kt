package expo.modules.restalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ProcessLifecycleOwner

/** Llega a la hora del aviso, aunque la app esté cerrada. */
class RestAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    // Con la app a la vista ya avisan la barra y su propia vibración.
    if (ProcessLifecycleOwner.get().lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) return
    RestAlarm.vibrate(context, intent.getLongArrayExtra("pattern") ?: LongArray(0))
    RestAlarm.notify(
      context,
      intent.getStringExtra("title").orEmpty(),
      intent.getStringExtra("body").orEmpty(),
      intent.getStringExtra("url").orEmpty()
    )
  }
}
