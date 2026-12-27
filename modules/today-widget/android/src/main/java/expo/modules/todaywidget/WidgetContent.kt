package expo.modules.todaywidget

import android.content.Context
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Por dónde se sigue. `picture`: el nombre de su figura dentro de la app; vacío si no tiene. */
internal class Next(val name: String, val text: String, val url: String, val open: String, val picture: String)

/** Un número o un día de la semana: lo grande y lo de abajo. En un día, `value` es su estado. */
internal class Small(val value: String, val label: String)

/** Lo que muestra el widget un día, ya escrito por la app en su idioma (`WidgetFace` en `src/domain/widget.ts`). */
internal class Face(
  val label: String,
  val title: String,
  val count: String = "",
  val text: String = "",
  /** Series hechas y las que van, por ejercicio. */
  val parts: List<Pair<Int, Int>> = emptyList(),
  val next: Next? = null,
  val body: Body? = null,
  val stats: List<Small> = emptyList(),
  val week: List<Small> = emptyList()
)

/** El descanso que corre: lo deja escrito `modules/rest-alarm` (`RestNow`). */
internal class Rest(val endsAt: Long, val url: String, said: JSONObject) {
  val label: String = said.getString("label")
  val next: String = said.getString("next")
  val name: String = said.getString("name")
  val set: String = said.getString("set")
  val skip: String = said.getString("skip")
}

/** Lo último que dejó la app: una cara por día, para que siga al día aunque no se abra. */
internal object WidgetContent {
  private const val FILE = "today-widget"
  private const val KEY = "content"

  fun save(context: Context, content: String) {
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, content).apply()
  }

  /** La de hoy; null si la app lleva muchos días sin abrirse, nunca se abrió o lo guardado es de una versión anterior. */
  fun today(context: Context): Face? = try {
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY, null)?.let { find(JSONObject(it)) }
  } catch (e: JSONException) {
    null
  }

  private fun find(content: JSONObject): Face? {
    // La fecha del celular, como la guarda la app.
    val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    val day = content.getJSONArray("days").objects().find { it.getString("date") == today } ?: return null
    return Face(
      label = day.getString("label"),
      title = day.getString("title"),
      count = day.getString("count"),
      text = day.getString("text"),
      parts = day.getJSONArray("parts").let { all ->
        List(all.length()) { i -> all.getJSONArray(i).let { it.getInt(0) to it.getInt(1) } }
      },
      next = day.optJSONObject("next")?.let {
        Next(
          it.getString("name"),
          it.getString("text"),
          it.getString("url"),
          it.getString("open"),
          it.optString("picture")
        )
      },
      body = day.optJSONObject("body")?.let { Body(content.getJSONObject("figure"), it) },
      stats = day.getJSONArray("stats").objects().map { Small(it.getString("value"), it.getString("label")) },
      week = day.getJSONArray("week").objects().map { Small(it.getString("state"), it.getString("letter")) }
    )
  }

  fun rest(context: Context): Rest? = try {
    context.getSharedPreferences("rest-now", Context.MODE_PRIVATE).getString("rest", null)?.let {
      val rest = JSONObject(it)
      Rest(rest.getLong("endsAt"), rest.getString("url"), rest.getJSONObject("widget"))
        .takeIf { now -> now.endsAt > System.currentTimeMillis() }
    }
  } catch (e: JSONException) {
    null
  }
}

internal fun JSONArray.objects(): List<JSONObject> = List(length(), ::getJSONObject)
