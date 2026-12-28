package expo.modules.todaywidget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews

/** Lo que cabe en un tamaño, en dp. Los diseños están en `res/layout`. */
internal enum class Fit(val width: Float, val height: Float, val nameLines: Int = 1) {
  /** Un renglón: lo que sigue. Angosto no cabe el botón, y todo el widget hace lo mismo. */
  BAR(110f, 40f),
  TALL_BAR(110f, 76f, nameLines = 2),
  WIDE_BAR(230f, 40f),
  WIDE_TALL_BAR(230f, 76f, nameLines = 2),
  /** Dos celdas de ancho: qué toca y por dónde va. */
  SMALL_SQUARE(110f, 100f),
  SQUARE(110f, 156f),
  /** El nombre y lo que sigue, sin lo demás. */
  SHORT(230f, 100f),
  FULL(230f, 156f),
  FULL_WITH_BODY(300f, 156f),
  TALL(230f, 180f, nameLines = 2),
  TALL_WITH_BODY(300f, 180f, nameLines = 2);

  val isNarrowBar get() = this == BAR || this == TALL_BAR
  val isBar get() = isNarrowBar || this == WIDE_BAR || this == WIDE_TALL_BAR
  val isSquare get() = this == SMALL_SQUARE || this == SQUARE
  val hasBody get() = this == SQUARE || this == FULL_WITH_BODY || this == TALL_WITH_BODY
}

/**
 * Arma los diseños del widget: el de hoy y, mientras se descansa, el rojo con la cuenta. Al cambiar de tamaño, Android
 * escribe encima del diseño que ya está: lo que un tamaño esconde o cambia, los demás deben volver a ponerlo.
 */
internal class WidgetViews(private val context: Context) {
  private val face = WidgetContent.today(context)
  private val rest = WidgetContent.rest(context)
  private val themed = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
  private val dark =
    context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
  private val byDay: Bitmap? by lazy { if (themed || !dark) face?.body?.draw(context, false) else null }
  private val byNight: Bitmap? by lazy { if (themed || dark) face?.body?.draw(context, true) else null }

  fun of(fit: Fit): RemoteViews = when {
    rest != null -> resting(fit, rest)
    face == null -> layout(R.layout.today_widget_closed).apply {
      setTextViewText(R.id.today_widget_title, context.applicationInfo.loadLabel(context.packageManager))
      val narrow = fit.isNarrowBar || fit.isSquare
      val text = if (narrow) R.string.today_widget_open_short else R.string.today_widget_open
      setTextViewText(R.id.today_widget_text, context.getString(text))
      setOnClickPendingIntent(android.R.id.background, open("gym://hoy"))
    }
    else -> today(fit, face)
  }

  private fun today(fit: Fit, face: Face): RemoteViews {
    val views = layout(
      when {
        fit.isBar -> R.layout.today_widget_bar
        fit.isSquare -> R.layout.today_widget_square
        else -> R.layout.today_widget
      }
    )
    views.setOnClickPendingIntent(android.R.id.background, open("gym://hoy"))
    views.text(R.id.today_widget_label, face.label)
    // Un nombre doble («Pecho/Espalda») se puede partir después de la raya.
    views.text(R.id.today_widget_title, face.title.replace("/", "/\u200B"))
    if (fit.isBar) {
      views.show(R.id.today_widget_whole, face.next == null)
      views.text(R.id.today_widget_text, face.text)
      views.next(face.next, fit, picture = !fit.isNarrowBar)
      views.show(R.id.today_widget_play, !fit.isNarrowBar)
      if (fit.isNarrowBar && face.next != null) {
        views.setOnClickPendingIntent(android.R.id.background, open(face.next.url))
      }
      return views
    }
    val short = fit == Fit.SHORT || fit == Fit.SMALL_SQUARE
    // Ya terminado, los números van aparte.
    val counts = if (fit.isSquare) !short || face.next != null else !short && face.next != null
    views.text(R.id.today_widget_count, if (counts) face.count else "")
    views.show(R.id.today_widget_label, !short)
    views.setInt(R.id.today_widget_title, "setMaxLines", if (fit == Fit.SQUARE) 2 else 1)
    views.parts(if (fit == Fit.SHORT) emptyList() else face.parts)
    views.text(R.id.today_widget_text, face.text)
    val body = face.body != null && fit.hasBody
    views.show(R.id.today_widget_body, body)
    if (body) views.body()
    if (fit.isSquare) return views

    val done = face.stats.isNotEmpty()
    views.show(R.id.today_widget_check, done)
    val side = if (body) R.dimen.today_widget_beside_body else if (done) R.dimen.today_widget_beside_check else 0
    views.setViewPadding(R.id.today_widget_head, 0, 0, if (side == 0) 0 else px(side), 0)
    views.fill(R.id.today_widget_stats, if (short) emptyList() else face.stats) {
      layout(R.layout.today_widget_stat).apply {
        setTextViewText(R.id.today_widget_stat_value, it.value)
        setTextViewText(R.id.today_widget_stat_label, it.label)
      }
    }
    views.fill(R.id.today_widget_week, if (short) emptyList() else face.week) {
      layout(R.layout.today_widget_day).apply {
        val box = when (it.value) {
          "hecho" -> R.drawable.today_widget_day_done
          "hoy" -> R.drawable.today_widget_day_today
          else -> R.drawable.today_widget_day_empty
        }
        setInt(R.id.today_widget_day_box, "setBackgroundResource", box)
        setImageViewResource(R.id.today_widget_day_box, if (it.value == "hecho") R.drawable.today_widget_check else 0)
        setTextViewText(R.id.today_widget_day_letter, it.label)
      }
    }
    views.next(face.next, fit, picture = true)
    return views
  }

  /** El renglón del ejercicio que sigue. El botón abre su hoja; lo demás abre Hoy. */
  private fun RemoteViews.next(next: Next?, fit: Fit, picture: Boolean) {
    show(R.id.today_widget_row, next != null)
    if (next == null) return
    setTextViewText(R.id.today_widget_next_name, next.name)
    setInt(R.id.today_widget_next_name, "setMaxLines", fit.nameLines)
    setTextViewText(R.id.today_widget_next_text, next.text)
    setContentDescription(R.id.today_widget_play, next.open)
    setOnClickPendingIntent(R.id.today_widget_play, open(next.url))
    // En la app instalada las figuras quedan guardadas con su nombre, que puede venir como dirección de archivo.
    val name = next.picture.substringAfterLast('/').substringBefore('.')
    val image =
      if (picture && name.isNotEmpty()) context.resources.getIdentifier(name, "drawable", context.packageName) else 0
    show(R.id.today_widget_picture, image != 0)
    if (image != 0) setImageViewResource(R.id.today_widget_picture, image)
  }

  /** Un pedazo por ejercicio. */
  private fun RemoteViews.parts(parts: List<Pair<Int, Int>>) = fill(R.id.today_widget_parts, parts) { (done, sets) ->
    layout(R.layout.today_widget_part).apply {
      setProgressBar(R.id.today_widget_part, maxOf(sets, 1), done, false)
    }
  }

  private fun RemoteViews.body() {
    if (themed) {
      val (day, night) = listOf(byDay, byNight).map { Icon.createWithBitmap(it!!) }
      setIcon(R.id.today_widget_body, "setImageIcon", day, night)
    } else {
      setImageViewBitmap(R.id.today_widget_body, byDay ?: byNight)
    }
  }

  private fun resting(fit: Fit, rest: Rest): RemoteViews {
    val views = layout(
      when {
        fit.isSquare || fit == Fit.TALL_BAR -> R.layout.today_widget_rest_square
        // Bajo no caben los botones debajo: todo en un renglón.
        fit.isBar || fit == Fit.SHORT -> R.layout.today_widget_rest_bar
        else -> R.layout.today_widget_rest
      }
    )
    views.setOnClickPendingIntent(android.R.id.background, open(rest.url))
    views.setChronometerCountDown(R.id.today_widget_clock, true)
    val base = SystemClock.elapsedRealtime() + rest.endsAt - System.currentTimeMillis()
    views.setChronometer(R.id.today_widget_clock, base, null, true)
    views.text(R.id.today_widget_next_name, rest.name)
    views.text(R.id.today_widget_next_text, rest.set)
    if (fit.isSquare || fit == Fit.TALL_BAR) {
      val small = fit != Fit.SQUARE
      views.clock(if (small) 30f else 44f)
      if (fit == Fit.TALL_BAR) views.show(R.id.today_widget_next_text, false)
      views.text(R.id.today_widget_label, if (small) "" else rest.label)
      views.text(R.id.today_widget_next_label, if (small) "" else rest.next)
      views.setInt(R.id.today_widget_next_name, "setMaxLines", if (small) 1 else 2)
      return views
    }
    views.setTextViewText(R.id.today_widget_skip, rest.skip)
    views.setOnClickPendingIntent(R.id.today_widget_skip, tellRest("SKIP", 0))
    // Tan angosto solo cabe la cuenta.
    views.show(R.id.today_widget_next, fit != Fit.BAR)
    views.show(R.id.today_widget_skip, fit != Fit.BAR)
    if (fit.isBar || fit == Fit.SHORT) {
      views.setInt(R.id.today_widget_next_name, "setMaxLines", if (fit == Fit.WIDE_BAR) 1 else 2)
    } else {
      // Con tres celdas de ancho, la cuenta grande no deja leer el nombre.
      views.clock(if (fit == Fit.FULL || fit == Fit.TALL) 40f else 52f)
      views.setTextViewText(R.id.today_widget_label, rest.label)
      views.text(R.id.today_widget_next_label, rest.next)
      views.setOnClickPendingIntent(R.id.today_widget_minus, tellRest("SHIFT", -STEP_SEC))
      views.setOnClickPendingIntent(R.id.today_widget_plus, tellRest("SHIFT", STEP_SEC))
    }
    return views
  }

  private fun layout(id: Int) = RemoteViews(context.packageName, id)

  private fun px(dimen: Int) = context.resources.getDimensionPixelSize(dimen)

  private fun RemoteViews.clock(sp: Float) =
    setTextViewTextSize(R.id.today_widget_clock, TypedValue.COMPLEX_UNIT_SP, sp)

  private fun RemoteViews.show(id: Int, on: Boolean) = setViewVisibility(id, if (on) View.VISIBLE else View.GONE)

  /** Escribe el texto; vacío, no ocupa lugar. */
  private fun RemoteViews.text(id: Int, text: String) {
    setTextViewText(id, text)
    show(id, text.isNotEmpty())
  }

  private fun <T> RemoteViews.fill(id: Int, items: List<T>, view: (T) -> RemoteViews) {
    removeAllViews(id)
    items.forEach { addView(id, view(it)) }
    show(id, items.isNotEmpty())
  }

  private fun open(url: String): PendingIntent? =
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      it.setAction(Intent.ACTION_VIEW).setData(Uri.parse(url))
      PendingIntent.getActivity(context, 0, it, FLAGS)
    }

  /** Los botones del descanso los atiende `modules/rest-alarm`, aunque la app esté cerrada. */
  private fun tellRest(action: String, bySec: Int): PendingIntent {
    val intent = Intent("expo.modules.restalarm.$action")
      .setClassName(context.packageName, "expo.modules.restalarm.RestAlarmReceiver")
      .putExtra("by", bySec)
    return PendingIntent.getBroadcast(context, bySec, intent, FLAGS)
  }

  companion object {
    const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    private const val STEP_SEC = 15
  }
}
