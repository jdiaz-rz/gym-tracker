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

internal class Button(json: JSONObject) {
  val label: String = json.getString("label")
  val url: String = json.getString("url")
  val isRecord = json.optString("kind") == "grabar"
}

/** Lo que sigue: el próximo día o el próximo ejercicio. `picture`: el nombre de su figura en la app; vacío si no tiene. */
internal class Then(json: JSONObject) {
  val on: String = json.getString("when")
  val name: String = json.getString("name")
  val text: String = json.optString("text")
  val picture: String = json.optString("picture")
  val play = json.optJSONObject("play")?.let(::Button)
}

internal class Row(json: JSONObject) {
  val icon: String = json.getString("icon")
  val name: String = json.getString("name")
  val text: String = json.getString("text")
  val done = json.optBoolean("done")
}

/** Un ejercicio de hoy; `now`, el que sigue. */
internal class Exercise(json: JSONObject) {
  val name: String = json.getString("name")
  val done = json.getInt("done")
  val sets = json.getInt("sets")
  val now = json.getBoolean("now")
}

/** Un día de la semana con su marca: `check`, `moon`, `skip` o vacía. */
internal class WeekMark(json: JSONObject) {
  val letter: String = json.getString("letter")
  val mark: String = json.getString("mark")
  val today = json.getBoolean("today")
}

/** Una cosa a cada lado: «Mañana» y lo que toca. */
internal data class Words(val on: String, val name: String)

private fun JSONObject.words(key: String) = optJSONObject(key)?.let(::wordsOf)
private fun wordsOf(json: JSONObject) = Words(json.getString("when"), json.getString("name"))

/** Lo que va arriba a la derecha y su ancho en dp. */
internal data class Corner(val what: String, val size: Float)

private fun cornerOf(json: JSONObject) =
  json.optJSONObject("corner")?.let { Corner(it.getString("what"), it.getDouble("size").toFloat()) }

/** Cuánto va de cada pedazo de la barra. */
private fun partsOf(json: JSONArray) = List(json.length()) { i -> json.getJSONArray(i).let { it.getInt(0) to it.getInt(1) } }

/** Lo que dice un tamaño de dos filas (`WidgetPanel` en `src/domain/widget-card.ts`). */
internal class Panel(json: JSONObject) {
  val marks = json.getJSONArray("marks").strings()
  val label: String = json.getString("label")
  val title: String = json.getString("title")
  val size = json.getDouble("size").toFloat()
  val gap = json.getDouble("gap").toFloat()
  val strong: String = json.getString("strong")
  val text: String = json.getString("text")
  val figures = figuresOf(json.getJSONArray("figures"))
  val rows = json.getJSONArray("rows").objects().map(::Row)
  val corner = cornerOf(json)
  val line: String = json.getJSONArray("line").getString(0)
  val lineBold: String = json.getJSONArray("line").getString(1)
  val parts = partsOf(json.getJSONArray("parts"))
  val under: String = json.getString("under")
  val then = json.optJSONObject("then")?.let(::Then)
  val divider = json.getBoolean("divider")
  val buttons = json.getJSONArray("buttons").objects().map(::Button)
}

/** Números con lo que son. */
private fun figuresOf(json: JSONArray) = json.objects().map { it.getString("n") to it.getString("unit") }

/** Lo que dice el tamaño de cuatro filas (`WidgetTall` en `src/domain/widget-tall.ts`). */
internal class Tall(json: JSONObject) {
  val marks = json.getJSONArray("marks").strings()
  val label: String = json.getString("label")
  val title: String = json.getString("title")
  val unit: String = json.getString("unit")
  val size = json.getDouble("size").toFloat()
  val text: String = json.getString("text")
  val under = json.words("under")
  val figures = figuresOf(json.getJSONArray("figures"))
  val corner = cornerOf(json)
  val parts = partsOf(json.getJSONArray("parts"))
  val list = json.getJSONArray("list").objects().map(::Exercise)
  val more: String = json.getString("more")
  val rows = json.getJSONArray("rows").objects().map(::Row)
  val line: String = json.getString("line")
  val outings = partsOf(json.getJSONArray("outings"))
  val week = json.getJSONArray("week").objects().map(::WeekMark)
  val pairs = json.getJSONArray("pairs").objects().map(::wordsOf)
  val then = json.optJSONObject("then")?.let(::Then)
  val soFar = json.words("soFar")
  val buttons = json.getJSONArray("buttons").objects().map(::Button)
}

/** Lo que dice un tamaño de una fila (`WidgetLine`). */
internal class Line(json: JSONObject) {
  val icon: String = json.getString("icon")
  val picture: String = json.optString("picture")
  val title: String = json.getString("title")
  val text: String = json.getString("text")
  val side = json.optJSONObject("side")?.let(::Then)
  val parts = partsOf(json.getJSONArray("parts"))
  val play = json.optJSONObject("play")?.let(::Button)
  val button = json.optJSONObject("button")?.let(::Button)
}

/** Una tarjeta, ya en palabras para cada tamaño (`WidgetCard`). */
internal class Card(json: JSONObject, figure: JSONObject) {
  /** El deporte que queda por hacer hoy; vacío, no va en rojo. */
  val red: String = json.text("red")
  val wide = Panel(json.getJSONObject("wide"))
  val medium = Panel(json.getJSONObject("medium"))
  val square = Panel(json.getJSONObject("square"))
  val bar = Line(json.getJSONObject("bar"))
  val small = Line(json.getJSONObject("small"))
  /** Solo en el widget de Hoy. */
  val tall = json.optJSONObject("tall")?.let(::Tall)
  val body = json.optJSONObject("body")?.let { Body(figure, it) }
  val faded = json.getBoolean("faded")
  val route = json.optJSONArray("route")?.let { r -> Route(List(r.length(), r::getJSONArray)) }
  val url: String = json.getString("url")
}

internal class Day(json: JSONObject) {
  val letter: String = json.getString("letter")
  val icons = json.getJSONArray("icons").strings()
  val active = json.getBoolean("active")
  val missed = json.getBoolean("missed")
  val today = json.getBoolean("today")
}

/** `WidgetWeek` en `src/domain/widget-week.ts`. */
internal class Week(json: JSONObject) {
  val title: String = json.getString("title")
  val count: String = json.getString("count")
  val number: String = json.getString("number")
  val unit: String = json.getString("unit")
  val sports = json.getJSONArray("sports").strings()
  val days = json.getJSONArray("days").objects().map(::Day)
  private val complete = json.optJSONObject("complete")
  val isComplete = complete != null
  val short: String = complete?.getString("short") ?: ""
}

/** El descanso que corre: lo deja escrito `modules/rest-alarm` (`RestNow`). */
internal class Rest(val endsAt: Long, val url: String, said: JSONObject) {
  val label: String = said.getString("label")
  val next: String = said.getString("next")
  val name: String = said.getString("name")
  /** El que sigue y su serie, en un renglón. */
  val line: String = said.getString("line")
  val skip: String = said.getString("skip")
}

/** La salida que se está grabando: la deja escrita `modules/rest-alarm` (`LiveOuting`). */
internal class Live(json: JSONObject) {
  val url: String = json.getString("url")
  val running = json.getBoolean("running")
  /** Lo que llevaba en movimiento a la hora `at`. */
  val movingMs = json.getLong("movingMs") + if (running) System.currentTimeMillis() - json.getLong("at") else 0
  val part = json.optDouble("part", -1.0)
  private val said = json.getJSONObject("widget")
  val label: String = json.getString("label")
  val icon: String = said.getString("icon")
  val amount: String = said.getString("amount")
  val unit: String = said.getString("unit")
  val clock: String = said.getString("clock")
  val small: String = said.getString("small")
  val timeUnit: String = said.getString("timeUnit")
  val pace: String = said.getString("pace")
  val paceUnit: String = said.getString("paceUnit")
  val paceShort: String = said.getString("paceShort")
  val left: String = said.getJSONArray("left").getString(0)
  val leftUnit: String = said.getJSONArray("left").getString(1)
  private val splits = said.optJSONObject("splits")
  val splitsLabel: String = splits?.getString("label") ?: ""
  val splitList = splits?.let { figuresOf(it.getJSONArray("list")) } ?: emptyList()
}

/** Por qué no hay nada que mostrar: nunca se ha abierto, no hay rutina o hace más de una semana que no se abre. */
internal enum class Missing { NEW, NO_ROUTINE, STALE }

/** Lo último que dejó la app: lo de cada día por separado, para que siga al día aunque no se abra. */
internal object WidgetContent {
  private const val FILE = "today-widget"
  private const val KEY = "content"

  fun save(context: Context, content: String) {
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, content).apply()
  }

  fun today(context: Context): Card? = of(context, "today", ::Card)

  fun outing(context: Context): Card? = of(context, "outing", ::Card)

  fun week(context: Context): Week? = of(context, "week") { week, _ -> Week(week) }

  /**
   * Lo de hoy para un widget; null si la app lleva muchos días sin abrirse, nunca se abrió o lo guardado es de una
   * versión anterior.
   */
  private fun <T> of(context: Context, widget: String, read: (JSONObject, JSONObject) -> T?): T? = saved {
    val content = content(context) ?: return null
    val day = content.getJSONArray("days").objects().find { it.getString("date") == dateNow() }
    day?.optJSONObject(widget)?.let { read(it, content.getJSONObject("figure")) }
  }

  fun missing(context: Context): Missing = saved {
    val dates = content(context)?.getJSONArray("days")?.objects()?.map { it.getString("date") } ?: return Missing.NEW
    when {
      dateNow() in dates -> Missing.NO_ROUTINE
      dates.isNotEmpty() && dates.last() < dateNow() -> Missing.STALE
      else -> Missing.NEW
    }
  } ?: Missing.NEW

  private fun content(context: Context): JSONObject? =
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY, null)?.let(::JSONObject)

  /** La fecha del celular, como la guarda la app. */
  private fun dateNow(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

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
