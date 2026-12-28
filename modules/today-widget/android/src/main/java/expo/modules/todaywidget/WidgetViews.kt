package expo.modules.todaywidget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews

/** Un dibujo para cada tema. */
internal class Picture(val day: Bitmap?, val night: Bitmap?)

/**
 * Las piezas con que cada widget arma sus diseños. Al cambiar de tamaño, Android escribe encima del diseño que ya está:
 * lo que un tamaño esconde o cambia, los demás deben volver a ponerlo.
 */
internal abstract class WidgetViews(protected val context: Context) {
  abstract fun of(fit: Fit): RemoteViews

  /** Desde Android 12 el celular cambia de tema sin volver a pedir el dibujo: se le mandan los dos. */
  private val themed = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
  private val dark =
    context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES

  protected fun picture(draw: (dark: Boolean) -> Bitmap) =
    Picture(if (themed || !dark) draw(false) else null, if (themed || dark) draw(true) else null)

  protected fun RemoteViews.picture(id: Int, picture: Picture?) {
    show(id, picture != null)
    if (picture == null) return
    if (themed) {
      val (day, night) = listOf(picture.day, picture.night).map { Icon.createWithBitmap(it!!) }
      setIcon(id, "setImageIcon", day, night)
    } else {
      setImageViewBitmap(id, picture.day ?: picture.night)
    }
  }

  /** Varios días sin abrir la app, o nunca. */
  protected fun closed(fit: Fit): RemoteViews = layout(R.layout.today_widget_closed).apply {
    setTextViewText(R.id.today_widget_title, context.applicationInfo.loadLabel(context.packageManager))
    val narrow = fit.isNarrowBar || fit.isSquare
    val text = if (narrow) R.string.today_widget_open_short else R.string.today_widget_open
    setTextViewText(R.id.today_widget_text, context.getString(text))
    setOnClickPendingIntent(android.R.id.background, open("gym://hoy"))
  }

  protected fun layout(id: Int) = RemoteViews(context.packageName, id)

  protected fun px(dp: Float) =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, dp, context.resources.displayMetrics).toInt()

  protected fun RemoteViews.size(id: Int, sp: Float) = setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, sp)

  /** Un nombre en grande: uno doble («Pecho/Espalda») se puede partir después de la raya. */
  protected fun RemoteViews.title(title: String, sp: Float, lines: Int) {
    text(R.id.today_widget_title, title.replace("/", "/\u200B"))
    size(R.id.today_widget_title, sp)
    setInt(R.id.today_widget_title, "setMaxLines", lines)
  }

  /** Si un nombre en negrita cabe en un renglón de ese ancho. */
  protected fun fitsLine(text: String, sp: Float, widthDp: Float): Boolean {
    val pen = Paint().apply {
      typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
      textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp, context.resources.displayMetrics)
    }
    return pen.measureText(text) <= px(widthDp)
  }

  protected fun RemoteViews.show(id: Int, on: Boolean) = setViewVisibility(id, if (on) View.VISIBLE else View.GONE)

  /** Escribe el texto; vacío, no ocupa lugar. */
  protected fun RemoteViews.text(id: Int, text: CharSequence) {
    setTextViewText(id, text)
    show(id, text.isNotEmpty())
  }

  protected fun <T> RemoteViews.fill(id: Int, items: List<T>, view: (T) -> RemoteViews) {
    removeAllViews(id)
    items.forEach { addView(id, view(it)) }
    show(id, items.isNotEmpty())
  }

  /** Una barra en pedazos: cuánto va de cada uno. */
  protected fun RemoteViews.parts(parts: List<Pair<Int, Int>>, red: Boolean = false) =
    fill(R.id.today_widget_parts, parts) { (done, total) ->
      layout(if (red) R.layout.today_widget_part_red else R.layout.today_widget_part).apply {
        setProgressBar(R.id.today_widget_part, maxOf(total, 1), done, false)
      }
    }

  /** El icono de un deporte o la luna; vacío, no se muestra. */
  protected fun RemoteViews.icon(id: Int, name: String, red: Boolean = false) {
    val drawable = iconOf(name, red)
    show(id, drawable != 0)
    if (drawable != 0) setImageViewResource(id, drawable)
  }

  protected fun iconOf(name: String, red: Boolean): Int = when (name) {
    "gym" -> if (red) R.drawable.today_widget_gym_on_red else R.drawable.today_widget_gym
    "running" -> if (red) R.drawable.today_widget_running_on_red else R.drawable.today_widget_running
    "caminata" -> if (red) R.drawable.today_widget_caminata_on_red else R.drawable.today_widget_caminata
    "ciclismo" -> if (red) R.drawable.today_widget_ciclismo_on_red else R.drawable.today_widget_ciclismo
    "moon" -> R.drawable.today_widget_moon
    else -> 0
  }

  protected fun decoOf(sport: String): Int = when (sport) {
    "caminata" -> R.drawable.today_widget_deco_caminata
    "ciclismo" -> R.drawable.today_widget_deco_ciclismo
    else -> R.drawable.today_widget_deco_running
  }

  /** La figura de un ejercicio. En la app instalada quedan guardadas con su nombre, que puede venir como dirección. */
  protected fun RemoteViews.figure(id: Int, picture: String) {
    val name = picture.substringAfterLast('/').substringBefore('.')
    val image = if (name.isEmpty()) 0 else context.resources.getIdentifier(name, "drawable", context.packageName)
    show(id, image != 0)
    if (image != 0) setImageViewResource(id, image)
  }

  protected fun open(url: String): PendingIntent? =
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      it.setAction(Intent.ACTION_VIEW).setData(Uri.parse(url))
      PendingIntent.getActivity(context, 0, it, FLAGS)
    }

  companion object {
    const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  }
}
