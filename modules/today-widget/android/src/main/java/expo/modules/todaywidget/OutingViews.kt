package expo.modules.todaywidget

import android.content.Context
import android.os.SystemClock
import android.widget.RemoteViews

/** El widget de Tu salida: los números mientras se graba y, si no, lo que toca, lo hecho o lo que viene. */
internal class OutingViews(context: Context) : WidgetViews(context) {
  private val live = WidgetContent.live(context)?.let { LiveViews(context, it) }
  private val card = WidgetContent.outing(context)?.let { CardViews(context, it) }

  override fun of(fit: Fit): RemoteViews = live?.of(fit) ?: card?.of(fit) ?: closed(fit)
}

/** Los números de la salida que se graba, iguales en Hoy y en Tu salida: mientras tanto es lo más importante. */
internal class LiveViews(context: Context, private val live: Live) : WidgetViews(context) {
  override fun of(fit: Fit): RemoteViews = when {
    fit.isBar -> line(fit)
    fit.isTallest -> tall()
    else -> panel(fit)
  }

  /** Roja mientras mide; en pausa, deja de estarlo. */
  private fun start(going: Int, paused: Int) = layout(if (live.running) going else paused).apply {
    setOnClickPendingIntent(android.R.id.background, open(live.url))
    setTextViewText(R.id.today_widget_title, live.amount)
    setTextViewText(R.id.today_widget_unit, live.unit)
  }

  private fun RemoteViews.clock(id: Int, format: String) {
    setChronometer(id, SystemClock.elapsedRealtime() - live.movingMs, format, live.running)
    // En pausa va escrito: la cuenta, aun parada, se pone al día cuando Android vuelve a dibujar el widget.
    if (!live.running) setTextViewText(id, format)
  }

  private fun line(fit: Fit): RemoteViews {
    val views = start(R.layout.today_widget_live_bar, R.layout.today_widget_paused_bar)
    val narrow = fit.isNarrow
    if (live.running) views.deco(if (narrow) "" else live.icon)
    views.icon(R.id.today_widget_corner, if (narrow) "" else live.icon, live.running)
    views.clock(R.id.today_widget_clock_small, live.small)
    views.show(R.id.today_widget_clock_small, narrow && !fit.isLow)
    views.clock(R.id.today_widget_clock, live.clock)
    views.show(R.id.today_widget_clock_box, !narrow)
    val pace = if (live.pace.isEmpty()) live.label else "${live.pace} ${live.paceShort}"
    views.text(R.id.today_widget_pace, if (live.running) pace else live.label)
    return views
  }

  private fun panel(fit: Fit): RemoteViews {
    val views = start(R.layout.today_widget_live, R.layout.today_widget_paused)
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
    views.figures(fit)
    return views
  }

  private fun tall(): RemoteViews {
    val views = start(R.layout.today_widget_live_tall, R.layout.today_widget_paused_tall)
    if (live.running) views.deco(live.icon)
    views.icon(R.id.today_widget_corner, live.icon, live.running)
    views.setTextViewText(R.id.today_widget_label, live.label)
    // Con tres cifras antes de la coma no cabe tan grande.
    views.size(R.id.today_widget_title, if (live.amount.length > 5) 62f else if (live.amount.length > 4) 70f else 80f)
    views.figures(Fit.TALLEST)
    // En el primer kilómetro aún no hay: los números bajan y no queda el hueco.
    views.show(R.id.today_widget_gap_splits, live.splitList.isNotEmpty())
    views.show(R.id.today_widget_splits_box, live.splitList.isNotEmpty())
    views.setTextViewText(R.id.today_widget_splits_label, live.splitsLabel)
    val split = if (live.running) R.layout.today_widget_split_red else R.layout.today_widget_split
    views.fill(R.id.today_widget_splits, live.splitList) { (n, unit) ->
      layout(split).apply {
        setTextViewText(R.id.today_widget_figure, n)
        setTextViewText(R.id.today_widget_figure_unit, unit)
      }
    }
    return views
  }

  /** La barra de lo de hoy, el tiempo, el ritmo y lo que falta. */
  private fun RemoteViews.figures(fit: Fit) {
    show(R.id.today_widget_part, live.part >= 0)
    if (live.part >= 0) setProgressBar(R.id.today_widget_part, STEPS, (live.part * STEPS).toInt(), false)
    clock(R.id.today_widget_clock, live.clock)
    setTextViewText(R.id.today_widget_clock_unit, live.timeUnit)
    val hasPace = live.pace.isNotEmpty()
    // Caben dos números; si el deporte no mide el ritmo, el segundo es lo que falta.
    val hasLeft = live.left.isNotEmpty() && (fit.isWide || !hasPace)
    show(R.id.today_widget_pace_box, hasPace)
    show(R.id.today_widget_gap_one, hasPace)
    setTextViewText(R.id.today_widget_pace, live.pace)
    setTextViewText(R.id.today_widget_pace_unit, if (fit.isSquare) live.paceShort else live.paceUnit)
    show(R.id.today_widget_left_box, hasLeft)
    show(R.id.today_widget_gap_two, hasLeft)
    setTextViewText(R.id.today_widget_left, live.left)
    setTextViewText(R.id.today_widget_left_unit, live.leftUnit)
  }

  private companion object {
    const val STEPS = 1000
  }
}
