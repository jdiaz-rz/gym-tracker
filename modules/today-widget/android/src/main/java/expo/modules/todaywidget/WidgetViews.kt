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

  private val missing by lazy { WidgetContent.missing(context) }

  /** Nada que mostrar: hace más de una semana que no se abre la app, nunca se abrió o no hay rutina. */
  protected fun closed(fit: Fit): RemoteViews {
    val noRoutine = missing == Missing.NO_ROUTINE
    val title = context.getString(if (noRoutine) R.string.today_widget_no_routine else R.string.today_widget_stale)
    val text = when (missing) {
      Missing.NO_ROUTINE -> context.getString(R.string.today_widget_no_routine_text)
      Missing.STALE -> context.getString(R.string.today_widget_stale_text)
      Missing.NEW -> ""
    }
    val views = layout(if (fit.isBar) R.layout.today_widget_closed else R.layout.today_widget_closed_panel)
    views.setOnClickPendingIntent(android.R.id.background, open(if (noRoutine) "gym://rutinas" else "gym://hoy"))
    views.text(R.id.today_widget_text, if (fit.isNarrow) "" else text)
    if (fit.isBar) {
      val short = if (noRoutine) title else context.getString(R.string.today_widget_stale_short)
      views.setTextViewText(R.id.today_widget_title, (if (fit.isNarrow) short else title).replace('\n', ' '))
      views.setInt(R.id.today_widget_title, "setMaxLines", if (fit.isNarrow && !fit.isLow) 2 else 1)
      return views
    }
    views.setTextViewText(R.id.today_widget_label, context.applicationInfo.loadLabel(context.packageManager))
    views.setTextViewText(R.id.today_widget_title, if (fit.isSquare) title.replace('\n', ' ') else title)
    views.size(R.id.today_widget_title, if (fit.isTallest) 31f else if (fit.isWide) 28f else if (fit.isSquare) 21f else 25f)
    views.size(R.id.today_widget_text, if (fit.isTallest) 15f else 14f)
    views.show(R.id.today_widget_logo_tall, fit.isTallest)
    views.show(R.id.today_widget_logo_wide, fit.isWide && !fit.isTallest)
    views.show(R.id.today_widget_logo_medium, !fit.isWide && !fit.isSquare)
    views.show(R.id.today_widget_logo_square, fit.isSquare)
    return views
  }

  protected fun layout(id: Int) = RemoteViews(context.packageName, id)

  protected fun px(dp: Float) =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, dp, context.resources.displayMetrics).toInt()

  protected fun RemoteViews.size(id: Int, sp: Float) = setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, sp)

  /** Un nombre doble («Pecho/Espalda») se puede partir después de la raya. */
  protected fun breakable(name: String) = name.replace("/", "/\u200B")

  /**
   * El título: si no cabe en los renglones que trae, primero baja la letra y después se parte en dos.
   * `room`: el ancho que tiene, en dp.
   */
  protected fun RemoteViews.title(title: String, sp: Float, room: Float) {
    val lines = title.split('\n')
    val sizes = generateSequence(sp) { it - 2f }.takeWhile { it >= minOf(sp, SMALL_TITLE) }
    val whole = sizes.firstOrNull { size -> lines.all { fitsLine(it, size, room) } }
    val broken = sizes.firstOrNull { size -> title.split(' ', '\n', '/').all { fitsLine("$it/", size, room) } }
    text(R.id.today_widget_title, breakable(title))
    size(R.id.today_widget_title, whole ?: broken ?: SMALL_TITLE)
    setInt(R.id.today_widget_title, "setMaxLines", if (whole != null) lines.size else 2)
  }

  /** El tamaño en el que ninguna palabra se parte, sin bajar de lo que se alcanza a leer. */
  protected fun sizeFor(text: String, sp: Float, room: Float): Float =
    generateSequence(sp) { it - 1f }.takeWhile { it > SMALL_WORD }
      .firstOrNull { size -> text.split(' ', '\n').all { fitsLine(it, size, room) } } ?: SMALL_WORD

  /** Si un nombre en negrita cabe en un renglón de ese ancho. */
  private fun fitsLine(text: String, sp: Float, widthDp: Float): Boolean {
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
  protected fun RemoteViews.parts(parts: List<Pair<Int, Int>>, piece: Int, id: Int = R.id.today_widget_parts) =
    fill(id, parts) { (done, total) ->
      layout(piece).apply { setProgressBar(R.id.today_widget_part, maxOf(total, 1), done, false) }
    }

  /** Las series de un ejercicio, una marca por cada una; `now`, la que sigue. */
  protected fun RemoteViews.sets(done: Int, total: Int, now: Boolean, red: Boolean = false) =
    fill(R.id.today_widget_sets, List(total) { it }) { i ->
      layout(if (red) R.layout.today_widget_set_red else R.layout.today_widget_set).apply {
        val mark = when {
          i < done -> if (red) R.drawable.today_widget_set_on_red else R.drawable.today_widget_set_on
          now && i == done -> if (red) R.drawable.today_widget_set_now_red else R.drawable.today_widget_set_now
          else -> if (red) R.drawable.today_widget_set_off_red else R.drawable.today_widget_set_off
        }
        setImageViewResource(R.id.today_widget_set, mark)
      }
    }

  /** Un botón; sin él, no se muestra. `words`: lleva escrito lo que hace. */
  protected fun RemoteViews.press(id: Int, button: Button?, words: Boolean = false) {
    show(id, button != null)
    if (button == null) return
    if (words) setTextViewText(id, button.label) else setContentDescription(id, button.label)
    setOnClickPendingIntent(id, open(button.url))
  }

  /** El icono de un deporte, la luna u otro; vacío, no se muestra. */
  protected fun RemoteViews.icon(id: Int, name: String, red: Boolean = false) {
    val drawable = iconOf(name, red)
    show(id, drawable != 0)
    if (drawable != 0) setImageViewResource(id, drawable)
  }

  /** Lo mismo en un cuadro de `box` dp donde se ve de `size`; `right` y `top`, lo que lo separa de esos bordes. */
  protected fun RemoteViews.iconIn(id: Int, name: String, box: Float, size: Float, red: Boolean, right: Int? = null, top: Int = 0) {
    icon(id, name, red)
    if (name.isEmpty()) return
    val spare = px(box - size)
    if (right == null) setViewPadding(id, 0, spare / 2, spare, spare - spare / 2)
    else setViewPadding(id, maxOf(spare - right, 0), top, right, maxOf(spare - top, 0))
  }

  /** El recorrido del fondo; vacío, no va. */
  protected fun RemoteViews.deco(sport: String) {
    show(R.id.today_widget_deco, sport.isNotEmpty())
    if (sport.isNotEmpty()) setImageViewResource(R.id.today_widget_deco, decoOf(sport))
  }

  private fun iconOf(name: String, red: Boolean): Int = when (name) {
    "gym" -> if (red) R.drawable.today_widget_gym_on_red else R.drawable.today_widget_gym
    "running" -> if (red) R.drawable.today_widget_running_on_red else R.drawable.today_widget_running
    "caminata" -> if (red) R.drawable.today_widget_caminata_on_red else R.drawable.today_widget_caminata
    "ciclismo" -> if (red) R.drawable.today_widget_ciclismo_on_red else R.drawable.today_widget_ciclismo
    "moon" -> R.drawable.today_widget_moon
    "skip" -> R.drawable.today_widget_skip
    "check" -> R.drawable.today_widget_checked
    "dash" -> R.drawable.today_widget_dash
    else -> 0
  }

  private fun decoOf(sport: String): Int = when (sport) {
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
    /** Un título no baja de aquí, en sp. */
    private const val SMALL_TITLE = 17f
    private const val SMALL_WORD = 12f
    const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  }
}
