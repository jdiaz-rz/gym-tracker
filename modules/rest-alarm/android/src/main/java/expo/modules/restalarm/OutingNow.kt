package expo.modules.restalarm

import android.content.Context
import android.content.Intent
import android.os.PowerManager
import org.json.JSONObject

/** La salida que se graba, escrita aquí para los widgets de Hoy y Tu salida. Es el JSON de `LiveOuting` en `index.ts`. */
internal object OutingNow {
  private const val FILE = "outing-now"
  private const val KEY = "outing"
  private val WIDGETS = listOf("TodayWidget", "OutingWidget")
  private const val WIDGET_OUTING = "expo.modules.todaywidget.OUTING"
  /** El GPS avisa cada segundo, y volver a dibujar el widget cuesta más que un aviso. El tiempo avanza solo. */
  private const val EVERY_MS = 10_000L

  private var toldAt = 0L
  private var wasRunning = false

  fun show(context: Context, live: JSONObject) {
    val now = System.currentTimeMillis()
    val running = live.getBoolean("running")
    if (now - toldAt < EVERY_MS && running == wasRunning) return
    // Con la pantalla apagada nadie lo ve: se pone al día con el primer punto al encenderla.
    if (!context.getSystemService(PowerManager::class.java).isInteractive && running == wasRunning) return
    toldAt = now
    wasRunning = running
    put(context, live.put("at", now).toString())
  }

  /** Terminó o se descartó. */
  fun clear(context: Context) {
    toldAt = 0
    put(context, null)
  }

  private fun put(context: Context, json: String?) {
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
    // Los widgets son otro módulo: se les avisa por su nombre, y si no están no pasa nada.
    for (name in WIDGETS)
      context.sendBroadcast(Intent(WIDGET_OUTING).setClassName(context.packageName, "expo.modules.todaywidget.$name"))
  }
}
