package expo.modules.todaywidget

import android.content.Context
import org.json.JSONException
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Lo que muestra el widget un día, ya escrito por la app en su idioma. Sin series que contar, `total` es 0. */
internal class Face(
  val label: String,
  val title: String,
  val text: String,
  val count: String,
  val done: Int,
  val total: Int
)

/** Lo último que dejó la app: una cara por día, para que siga al día aunque no se abra. */
internal object WidgetContent {
  private const val FILE = "today-widget"
  private const val KEY = "content"

  fun save(context: Context, content: String) {
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE).edit().putString(KEY, content).apply()
  }

  /** La de hoy; si la app lleva muchos días sin abrirse o nunca se abrió, una que pide abrirla. */
  fun today(context: Context): Face {
    val saved = context.getSharedPreferences(FILE, Context.MODE_PRIVATE).getString(KEY, null)
    return saved?.let(::find) ?: Face("", appName(context), context.getString(R.string.today_widget_open), "", 0, 0)
  }

  private fun find(content: String): Face? = try {
    // La fecha del celular, como la guarda la app.
    val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    val days = JSONObject(content).getJSONArray("days")
    (0 until days.length()).map(days::getJSONObject).find { it.getString("date") == today }?.let {
      Face(
        it.getString("label"),
        it.getString("title"),
        it.getString("text"),
        it.getString("count"),
        it.getInt("done"),
        it.getInt("total")
      )
    }
  } catch (e: JSONException) {
    null
  }

  private fun appName(context: Context) = context.applicationInfo.loadLabel(context.packageManager).toString()
}
