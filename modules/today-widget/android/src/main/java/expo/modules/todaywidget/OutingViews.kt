package expo.modules.todaywidget

import android.content.Context
import android.os.SystemClock
import android.widget.RemoteViews

/** El widget de Tu salida: los números mientras se graba y, si no, lo que toca, lo hecho o lo que viene. */
internal class OutingViews(context: Context) : WidgetViews(context) {
  private val live = WidgetContent.live(context)
  private val card = WidgetContent.outing(context)?.let { CardViews(context, it) }

  override fun of(fit: Fit): RemoteViews = if (live != null) recording(fit, live) else card?.of(fit) ?: closed(fit)

  private fun recording(fit: Fit, live: Live): RemoteViews {
    val low = fit.isBar || fit == Fit.SHORT || fit == Fit.SMALL_SQUARE
    val views = layout(
      when {
        low -> R.layout.today_widget_live_bar
        fit.isSquare -> R.layout.today_widget_live_square
        else -> R.layout.today_widget_live
      }
    )
    views.setOnClickPendingIntent(android.R.id.background, open(live.url))
    // En pausa el tiempo va escrito en `clock` y `line`: así no avanza.
    val base = SystemClock.elapsedRealtime() - live.movingMs
    val narrow = fit.isNarrowBar || fit == Fit.SMALL_SQUARE
    views.setChronometer(R.id.today_widget_clock, base, if (low && !narrow) live.line else live.clock, live.running)
    if (low) {
      views.icon(R.id.today_widget_icon, live.icon, red = true)
      views.text(R.id.today_widget_title, live.whole)
      views.text(R.id.today_widget_label, if (narrow) "" else live.label)
      return views
    }
    views.setImageViewResource(R.id.today_widget_deco, decoOf(live.icon))
    views.text(R.id.today_widget_label, live.label)
    views.text(R.id.today_widget_title, live.amount)
    views.text(R.id.today_widget_text, if (fit.isSquare) live.goal else live.unit)
    views.show(R.id.today_widget_part, live.part >= 0)
    if (live.part >= 0) views.setProgressBar(R.id.today_widget_part, STEPS, (live.part * STEPS).toInt(), false)
    if (fit.isSquare) return views
    views.icon(R.id.today_widget_icon, live.icon, red = true)
    views.show(R.id.today_widget_dot, live.running)
    views.setTextViewText(R.id.today_widget_pace, live.pace)
    views.text(R.id.today_widget_left, live.left)
    return views
  }

  private companion object {
    const val STEPS = 1000
  }
}
