package expo.modules.todaywidget

import android.app.Notification
import android.app.NotificationManager
import android.content.Context
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Por dónde se sigue. `picture`: el nombre de su figura dentro de la app; vacío si no tiene. */
internal class Next(json: JSONObject) {
  val name: String = json.getString("name")
  val text: String = json.getString("text")
  val url: String = json.getString("url")
  val open: String = json.getString("open")
  val picture: String = json.optString("picture")
}

/** Lo que falta por entrenar hoy (`WidgetNow` en `src/domain/widget.ts`). */
internal class Now(json: JSONObject, figure: JSONObject) {
  val label: String = json.getString("label")
  val title: String = json.getString("title")
  val count: String = json.getString("count")
  /** Series hechas y las que van, por ejercicio. */
  val parts = json.getJSONArray("parts").let { all ->
    List(all.length()) { i -> all.getJSONArray(i).let { it.getInt(0) to it.getInt(1) } }
  }
  val next = Next(json.getJSONObject("next"))
  val body = json.optJSONObject("body")?.let { Body(figure, it) }
}

internal class Words(json: JSONObject) {
  val label: String = json.getString("label")
  val title: String = json.getString("title")
  val text: String = json.getString("text")
}

/** Lo que viene después; `line`, en un solo renglón. */
internal class Then(json: JSONObject) {
  val on: String = json.getString("when")
  val name: String = json.getString("name")
  val line: String = json.optString("line")
  val picture: String = json.optString("picture")
}

internal class Row(json: JSONObject) {
  val icon: String = json.getString("icon")
  val name: String = json.getString("name")
  val text: String = json.getString("text")
}

/** Una tarjeta, ya en palabras para cada tamaño (`WidgetCard` en `src/domain/widget-card.ts`). */
internal class Card(json: JSONObject, figure: JSONObject) {
  val red = json.getBoolean("red")
  val icon: String = json.getString("icon")
  val sport: String = json.text("sport")
  val big = Words(json.getJSONObject("big"))
  val strong: String = json.getString("strong")
  val square = Words(json.getJSONObject("square"))
  private val bar = json.getJSONObject("bar")
  val barTitle: String = bar.getString("title")
  /** Para dos celdas de ancho, si el título no cabe. */
  val barShort: String = bar.optString("short")
  val barText: String = bar.getString("text")
  val barSmall: String = bar.getString("small")
  val barSide = bar.optJSONObject("side")?.let(::Then)
  val then = json.optJSONObject("then")?.let(::Then)
  private val progress = json.optJSONObject("progress")
  val progressText: String = progress?.getString("text") ?: ""
  val progressShort: String = progress?.getString("short") ?: ""
  val parts = progress?.getJSONArray("parts")?.let { all ->
    List(all.length()) { (if (all.getBoolean(it)) 1 else 0) to 1 }
  } ?: emptyList()
  val line: String = json.getString("line")
  val rows = json.getJSONArray("rows").objects().map(::Row)
  val body = json.optJSONObject("body")?.let { Body(figure, it) }
  val route = json.optJSONArray("route")?.let { r -> Route(List(r.length(), r::getJSONArray)) }
  val playLabel: String = json.optJSONObject("play")?.getString("label") ?: ""
  val playUrl: String = json.optJSONObject("play")?.getString("url") ?: ""
  val url: String = json.getString("url")
}

internal class Day(json: JSONObject) {
  val letter: String = json.getString("letter")
  val icons = json.getJSONArray("icons").strings()
  val active = json.getBoolean("active")
  val today = json.getBoolean("today")
}

/** `WidgetWeek` en `src/domain/widget-week.ts`. */
internal class Week(json: JSONObject) {
  val title: String = json.getString("title")
  val count: String = json.getString("count")
  val number: String = json.getString("number")
  val unit: String = json.getString("unit")
  val shortUnit: String = json.getString("shortUnit")
  val sports = json.getJSONArray("sports").strings()
  val days = json.getJSONArray("days").objects().map(::Day)
  private val complete = json.optJSONObject("complete")
  val isComplete = complete != null
  val completeTitle: String = complete?.getString("title") ?: ""
  val completeText: String = complete?.getString("text") ?: ""
}

/** El descanso que corre: lo deja escrito `modules/rest-alarm` (`RestNow`). */
internal class Rest(val endsAt: Long, val url: String, said: JSONObject) {
  val label: String = said.getString("label")
  val next: String = said.getString("next")
  val name: String = said.getString("name")
  val set: String = said.getString("set")
  val skip: String = said.getString("skip")
}

/** La salida que se está grabando: la deja escrita `modules/rest-alarm` (`LiveOuting`). */
internal class Live(json: JSONObject) {
  val url: String = json.getString("url")
  val running = json.getBoolean("running")
  /** Lo que llevaba en movimiento a la hora `at`. */
  val movingMs = json.getLong("movingMs") + if (running) System.currentTimeMillis() - json.getLong("at") else 0
  val part = json.optDouble("part", -1.0)
  val whole: String = json.getString("amount")
  val line: String = json.getString("line")
  private val said = json.getJSONObject("widget")
  val label: String = json.getString("label")
  val icon: String = said.getString("icon")
  val amount: String = said.getString("amount")
  val unit: String = said.getString("unit")
  val goal: String = said.getString("goal")
  val clock: String = said.getString("clock")
  val pace: String = said.getString("pace")
  val left: String = said.getString("left")
}

/** Lo último que dejó la app: lo de cada día por separado, para que siga al día aunque no se abra. */
internal object WidgetContent {
  private const val FILE = "today-widget"
  private const val KEY = "content"

  fun save(context: Context, content: String) {
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, content).apply()
  }

  fun now(context: Context): Now? = today(context, "today") { day, figure ->
    day.optJSONObject("now")?.let { Now(it, figure) }
  }

  fun card(context: Context): Card? = today(context, "today") { day, figure ->
    day.optJSONObject("card")?.let { Card(it, figure) }
  }

  fun outing(context: Context): Card? = today(context, "outing", ::Card)

  fun week(context: Context): Week? = today(context, "week") { week, _ -> Week(week) }

  /**
   * Lo de hoy para un widget; null si la app lleva muchos días sin abrirse, nunca se abrió o lo guardado es de una
   * versión anterior.
   */
  private fun <T> today(context: Context, widget: String, read: (JSONObject, JSONObject) -> T?): T? = saved {
    val text = context.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY, null) ?: return null
    val content = JSONObject(text)
    // La fecha del celular, como la guarda la app.
    val date = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    val day = content.getJSONArray("days").objects().find { it.getString("date") == date }
    day?.optJSONObject(widget)?.let { read(it, content.getJSONObject("figure")) }
  }

  fun rest(context: Context): Rest? = saved {
    context.getSharedPreferences("rest-now", Context.MODE_PRIVATE).getString("rest", null)?.let {
      val rest = JSONObject(it)
      Rest(rest.getLong("endsAt"), rest.getString("url"), rest.getJSONObject("widget"))
        .takeIf { now -> now.endsAt > System.currentTimeMillis() }
    }
  }

  fun live(context: Context): Live? = saved {
    // Mientras graba, el GPS tiene su aviso fijo. Sin él, lo escrito quedó de una grabación que Android cortó.
    val recording = context.getSystemService(NotificationManager::class.java).activeNotifications
      .any { it.notification.flags and Notification.FLAG_FOREGROUND_SERVICE != 0 }
    if (!recording) return null
    context.getSharedPreferences("outing-now", Context.MODE_PRIVATE).getString("outing", null)
      ?.let { Live(JSONObject(it)) }
  }

  private inline fun <T> saved(read: () -> T?): T? = try {
    read()
  } catch (e: JSONException) {
    null
  }
}

internal fun JSONArray.objects(): List<JSONObject> = List(length(), ::getJSONObject)
internal fun JSONArray.strings(): List<String> = List(length(), ::getString)

/** Vacío si falta: `optString` de un null escrito devuelve «null». */
private fun JSONObject.text(key: String): String = if (isNull(key)) "" else getString(key)
