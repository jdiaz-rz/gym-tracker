package expo.modules.todaywidget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.widget.RemoteViews

/** El widget de Hoy: lo que falta, mientras se descansa el rojo con la cuenta y, si no falta nada, una tarjeta. */
internal class TodayViews(context: Context) : WidgetViews(context) {
  private val now = WidgetContent.now(context)
  private val rest = WidgetContent.rest(context)
  private val card = WidgetContent.card(context)?.let { CardViews(context, it) }
  private val body by lazy { now?.body?.let { body -> picture { body.half(context, it, 95f, 80f) } } }
  private val smallBody by lazy { now?.body?.let { body -> picture { body.half(context, it, 76f, 64f) } } }

  override fun of(fit: Fit): RemoteViews = when {
    rest != null -> resting(fit, rest)
    now != null -> today(fit, now)
    else -> card?.of(fit) ?: closed(fit)
  }

  private fun today(fit: Fit, now: Now): RemoteViews {
    val views = layout(
      when {
        fit.isBar -> R.layout.today_widget_bar
        fit.isSquare -> R.layout.today_widget_square
        else -> R.layout.today_widget
      }
    )
    views.setOnClickPendingIntent(android.R.id.background, open("gym://hoy"))
    if (fit.isBar) {
      views.next(now.next, fit, picture = !fit.isNarrowBar)
      views.show(R.id.today_widget_play, !fit.isNarrowBar)
      if (fit.isNarrowBar) views.setOnClickPendingIntent(android.R.id.background, open(now.next.url))
      return views
    }
    val short = fit == Fit.SHORT || fit == Fit.SMALL_SQUARE
    views.text(R.id.today_widget_label, if (short) "" else now.label)
    views.title(now.title, if (fit.isSquare) 22f else 24f, if (fit == Fit.SQUARE) 2 else 1)
    views.text(R.id.today_widget_count, if (fit == Fit.SHORT) "" else now.count)
    views.parts(if (fit == Fit.SHORT) emptyList() else now.parts)
    views.picture(R.id.today_widget_body, if (!fit.hasBody) null else if (fit.isSquare) smallBody else body)
    if (fit.isSquare) return views
    val beside = if (now.body != null && fit.hasBody) px(98f) else 0
    views.setViewPadding(R.id.today_widget_head, 0, 0, beside, 0)
    // Con tres celdas, la figura solo va si deja leer el nombre: quedan la figura (56), el botón (60) y los bordes.
    val hasRoom = fit.isWide || fitsLine(now.next.name, 16f, fit.width - 32f - 56f - 60f)
    views.next(now.next, fit, picture = hasRoom)
    return views
  }

  /** El renglón del ejercicio que sigue. El botón abre su hoja; lo demás abre Hoy. */
  private fun RemoteViews.next(next: Next, fit: Fit, picture: Boolean) {
    setTextViewText(R.id.today_widget_next_name, next.name)
    setInt(R.id.today_widget_next_name, "setMaxLines", fit.nameLines)
    setTextViewText(R.id.today_widget_next_text, next.text)
    setContentDescription(R.id.today_widget_play, next.open)
    setOnClickPendingIntent(R.id.today_widget_play, open(next.url))
    figure(R.id.today_widget_picture, if (picture) next.picture else "")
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
      views.size(R.id.today_widget_clock, if (small) 30f else 44f)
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
      val low = fit == Fit.WIDE_BAR || fit == Fit.LONG_BAR
      views.setInt(R.id.today_widget_next_name, "setMaxLines", if (low) 1 else 2)
    } else {
      // Con tres celdas de ancho, la cuenta grande no deja leer el nombre.
      views.size(R.id.today_widget_clock, if (fit.isWide) 52f else 40f)
      views.setTextViewText(R.id.today_widget_label, rest.label)
      views.text(R.id.today_widget_next_label, rest.next)
      views.setOnClickPendingIntent(R.id.today_widget_minus, tellRest("SHIFT", -STEP_SEC))
      views.setOnClickPendingIntent(R.id.today_widget_plus, tellRest("SHIFT", STEP_SEC))
    }
    return views
  }

  /** Los botones del descanso los atiende `modules/rest-alarm`, aunque la app esté cerrada. */
  private fun tellRest(action: String, bySec: Int): PendingIntent {
    val intent = Intent("expo.modules.restalarm.$action")
      .setClassName(context.packageName, "expo.modules.restalarm.RestAlarmReceiver")
      .putExtra("by", bySec)
    return PendingIntent.getBroadcast(context, bySec, intent, FLAGS)
  }

  private companion object {
    const val STEP_SEC = 15
  }
}
