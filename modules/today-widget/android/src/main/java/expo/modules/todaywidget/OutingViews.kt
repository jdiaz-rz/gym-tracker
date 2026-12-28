package expo.modules.todaywidget

import android.content.Context
import android.os.SystemClock
import android.widget.RemoteViews

/** El widget de Tu salida: los números mientras se graba y, si no, lo que toca, lo hecho o lo que viene. */
internal class OutingViews(context: Context) : WidgetViews(context) {
  private val live = WidgetContent.live(context)
  private val card = WidgetContent.outing(context)?.let { CardViews(context, it) }

  override fun of(fit: Fit): RemoteViews = when {
    live == null -> card?.of(fit) ?: closed(fit)
    fit.isBar -> line(fit, live)
    else -> panel(fit, live)
  }

  /** Roja mientras mide; en pausa, deja de estarlo. */
  private fun start(live: Live, going: Int, paused: Int) = layout(if (live.running) going else paused).apply {
    setOnClickPendingIntent(android.R.id.background, open(live.url))
    setTextViewText(R.id.today_widget_title, live.amount)
    setTextViewText(R.id.today_widget_unit, live.unit)
  }

  private fun RemoteViews.clock(id: Int, live: Live, format: String) {
    setChronometer(id, SystemClock.elapsedRealtime() - live.movingMs, format, live.running)
    // En pausa va escrito: la cuenta, aun parada, se pone al día cuando Android vuelve a dibujar el widget.
    if (!live.running) setTextViewText(id, format)
  }

  private fun line(fit: Fit, live: Live): RemoteViews {
    val views = start(live, R.layout.today_widget_live_bar, R.layout.today_widget_paused_bar)
    val narrow = fit.isNarrow
    if (live.running) views.deco(if (narrow) "" else live.icon)
    views.icon(R.id.today_widget_corner, if (narrow) "" else live.icon, live.running)
    views.clock(R.id.today_widget_clock_small, live, live.small)
    views.show(R.id.today_widget_clock_small, narrow && !fit.isLow)
    views.clock(R.id.today_widget_clock, live, live.clock)
    views.show(R.id.today_widget_clock_box, !narrow)
    val pace = if (live.pace.isEmpty()) live.label else "${live.pace} ${live.paceShort}"
    views.text(R.id.today_widget_pace, if (live.running) pace else live.label)
    return views
  }

  private fun panel(fit: Fit, live: Live): RemoteViews {
    val views = start(live, R.layout.today_widget_live, R.layout.today_widget_paused)
    if (live.running) views.deco(live.icon)
    val edge = px(if (fit.isTall) 16f else 11f)
    views.setViewPadding(R.id.today_widget_panel, px(16f), edge, px(16f), edge)
    views.icon(R.id.today_widget_corner, if (fit.isWide) live.icon else "", live.running)
    views.setTextViewText(R.id.today_widget_label, live.label)
    val (big, small) = when {
      fit.isWide -> 54f to 24f
      fit.isSquare -> 37f to 17f
      else -> 48f to 22f
    }
    views.size(R.id.today_widget_title, if (fit.isTall) big else big * 0.8f)
    views.size(R.id.today_widget_unit, if (fit.isTall) small else small * 0.8f)
    views.show(R.id.today_widget_part, live.part >= 0)
    if (live.part >= 0) views.setProgressBar(R.id.today_widget_part, STEPS, (live.part * STEPS).toInt(), false)
    views.clock(R.id.today_widget_clock, live, live.clock)
    views.setTextViewText(R.id.today_widget_clock_unit, live.timeUnit)
    val hasPace = live.pace.isNotEmpty()
    // Caben dos números; si el deporte no mide el ritmo, el segundo es lo que falta.
    val hasLeft = live.left.isNotEmpty() && (fit.isWide || !hasPace)
    views.show(R.id.today_widget_pace_box, hasPace)
    views.show(R.id.today_widget_gap_one, hasPace)
    views.setTextViewText(R.id.today_widget_pace, live.pace)
    views.setTextViewText(R.id.today_widget_pace_unit, if (fit.isSquare) live.paceShort else live.paceUnit)
    views.show(R.id.today_widget_left_box, hasLeft)
    views.show(R.id.today_widget_gap_two, hasLeft)
    views.setTextViewText(R.id.today_widget_left, live.left)
    views.setTextViewText(R.id.today_widget_left_unit, live.leftUnit)
    return views
  }

  private companion object {
    const val STEPS = 1000
  }
}
