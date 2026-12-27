package expo.modules.restalarm

import android.content.Context
import android.content.Intent
import org.json.JSONObject

/**
 * El descanso que corre. Lo deja escrito la app y vive aquí para que el widget lo pueda alargar, acortar o saltar aunque
 * la app esté cerrada. Es el JSON de `RestNow` en `index.ts`; el widget lee el mismo.
 */
internal object RestNow {
  const val SHIFT = "expo.modules.restalarm.SHIFT"
  const val SKIP = "expo.modules.restalarm.SKIP"
  const val BY = "by"
  private const val FILE = "rest-now"
  private const val KEY = "rest"
  private const val WIDGET = "expo.modules.todaywidget.TodayWidget"
  private const val WIDGET_REST = "expo.modules.todaywidget.REST"
  /** Lo mínimo que puede durar un descanso, como en la app. */
  private const val MIN_SEC = 15

  fun start(context: Context, json: String) {
    RestAlarm.cancel(context)
    put(context, JSONObject(json))
  }

  private fun put(context: Context, rest: JSONObject) {
    prefs(context).edit().putString(KEY, rest.toString()).apply()
    val endsAt = rest.getLong("endsAt")
    val url = rest.getString("url")
    rest.optJSONObject("warn")?.let {
      val at = endsAt - it.getLong("before")
      if (at > System.currentTimeMillis() + 1000) RestAlarm.schedule(context, RestAlarm.WARN, alertOf(it, at, url))
    }
    // Sin aviso final también hace falta: vacío, solo quita la cuenta y el rojo del widget.
    RestAlarm.schedule(context, RestAlarm.END, alertOf(rest.optJSONObject("end") ?: JSONObject(), endsAt, url))
    rest.optJSONObject("live")?.let { LiveNotice.rest(context, it, endsAt, url) }
    tellWidget(context)
  }

  private fun alertOf(o: JSONObject, at: Long, url: String) = RestAlert(
    at.toDouble(),
    o.optString("title"),
    o.optString("body"),
    url,
    o.optJSONArray("pattern")?.let { p -> List(p.length(), p::getInt) } ?: emptyList()
  )

  /** Desde el widget: suma o quita segundos, con la misma regla que los botones de la app. */
  fun shift(context: Context, bySec: Int) {
    val rest = read(context) ?: return
    val before = rest.getInt("durationSec")
    val after = maxOf(MIN_SEC, before + bySec)
    if (after == before) return
    rest.put("durationSec", after).put("endsAt", rest.getLong("endsAt") + (after - before) * 1000L)
    RestAlarm.cancel(context)
    put(context, rest)
    RestAlarmModule.tell(rest.getLong("endsAt"), after)
  }

  fun skip(context: Context) {
    RestAlarm.cancel(context)
    RestAlarmModule.tell(0, 0)
  }

  /** Terminó o se quitó. */
  fun clear(context: Context) {
    if (prefs(context).getString(KEY, null) == null) return
    prefs(context).edit().remove(KEY).apply()
    LiveNotice.cancelRest(context)
    tellWidget(context)
  }

  private fun read(context: Context): JSONObject? =
    prefs(context).getString(KEY, null)?.let(::JSONObject)?.takeIf {
      it.getLong("endsAt") > System.currentTimeMillis()
    }

  private fun prefs(context: Context) = context.getSharedPreferences(FILE, Context.MODE_PRIVATE)

  /** El widget es otro módulo: se le avisa por su nombre, y si no está no pasa nada. */
  private fun tellWidget(context: Context) {
    context.sendBroadcast(Intent(WIDGET_REST).setClassName(context.packageName, WIDGET))
  }
}
