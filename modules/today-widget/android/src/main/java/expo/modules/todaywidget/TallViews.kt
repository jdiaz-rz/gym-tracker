package expo.modules.todaywidget

import android.content.Context
import android.widget.RemoteViews

/** La tarjeta de Hoy en cuatro filas: los ejercicios, la semana y las salidas, según lo que toque. */
internal class TallViews(context: Context, card: Card, private val tall: Tall) : CornerViews(context, card) {
  override fun of(fit: Fit): RemoteViews {
    val views = layout(if (red) R.layout.today_widget_tall_due else R.layout.today_widget_tall)
    views.setOnClickPendingIntent(android.R.id.background, open(card.url))
    if (red) views.deco(card.red)
    views.head(fit, views.corner(tall.corner, fit))
    views.parts(tall.parts, R.layout.today_widget_part)
    views.fill(R.id.today_widget_list, tall.list) { exercise(it, it === tall.list.first()) }
    views.text(R.id.today_widget_more, tall.more)
    views.fill(R.id.today_widget_rows, tall.rows) { row(it, it === tall.rows.first()) }
    views.text(R.id.today_widget_line, tall.line)
    val part = if (red) R.layout.today_widget_part_red else R.layout.today_widget_part
    views.parts(tall.outings, part, R.id.today_widget_outings)
    views.show(R.id.today_widget_outings_box, tall.outings.isNotEmpty())
    views.fill(R.id.today_widget_week, tall.week, ::day)
    views.fill(R.id.today_widget_pairs, tall.pairs) { (on, name) ->
      layout(if (red) R.layout.today_widget_pair_red else R.layout.today_widget_pair).apply {
        setTextViewText(R.id.today_widget_pair_when, on)
        setTextViewText(R.id.today_widget_pair_name, name)
      }
    }
    views.show(R.id.today_widget_pairs_box, tall.pairs.isNotEmpty())
    views.then(tall.then)
    views.buttons()
    views.gaps()
    return views
  }

  /** `beside`: el ancho de lo que va a la derecha. */
  private fun RemoteViews.head(fit: Fit, beside: Float) {
    fill(R.id.today_widget_marks, tall.marks) {
      layout(if (tall.label.isEmpty()) R.layout.today_widget_mark_big else R.layout.today_widget_mark).apply {
        // Sobre rojo el chulo va sin círculo.
        if (red && it == "check") setImageViewResource(R.id.today_widget_mark, R.drawable.today_widget_check)
        else icon(R.id.today_widget_mark, it)
      }
    }
    text(R.id.today_widget_label, tall.label)
    // Un icono solo acompaña a los primeros renglones: lo de abajo usa todo el ancho.
    val room = fit.width - 2 * EDGE - beside
    title(tall.title, tall.size, if (tall.unit.isEmpty()) room else room - UNIT)
    setViewPadding(R.id.today_widget_title, 0, px(if (tall.marks.isEmpty()) 1f else 8f), 0, 0)
    text(R.id.today_widget_unit, tall.unit)
    text(R.id.today_widget_text, tall.text)
    val isLong = tall.corner?.what == WHOLE || tall.corner?.what == ROUTE || tall.corner?.what == HALF
    setViewPadding(R.id.today_widget_head, 0, 0, if (isLong) px(beside) else 0, 0)
    show(R.id.today_widget_under_box, tall.under != null)
    text(R.id.today_widget_under_when, tall.under?.on ?: "")
    text(R.id.today_widget_under_name, tall.under?.name ?: "")
    fill(R.id.today_widget_figures, tall.figures) { (n, unit) ->
      layout(R.layout.today_widget_figure_tall).apply {
        setTextViewText(R.id.today_widget_figure, n)
        setTextViewText(R.id.today_widget_figure_unit, unit)
        // Tres apenas caben al lado del cuerpo.
        val gap = if (tall.figures.size > 2) 10f else 18f
        setViewPadding(R.id.today_widget_figure_box, if (n to unit == tall.figures.first()) 0 else px(gap), 0, 0, 0)
      }
    }
    // Junto al cuerpo entero, los números quedan a la altura de los pies.
    setViewPadding(R.id.today_widget_figures, 0, px(if (tall.corner?.what == WHOLE) 38f else 16f), 0, 0)
  }

  private fun exercise(it: Exercise, first: Boolean) = layout(R.layout.today_widget_exercise).apply {
    show(R.id.today_widget_exercise_divider, !first)
    val all = it.done >= it.sets
    text(R.id.today_widget_exercise_done, if (all) it.name else "")
    text(R.id.today_widget_exercise_now, if (it.now && !all) it.name else "")
    text(R.id.today_widget_exercise, if (it.now || all) "" else it.name)
    sets(it.done, it.sets, it.now)
  }

  private fun row(it: Row, first: Boolean) =
    layout(if (red) R.layout.today_widget_tall_row_red else R.layout.today_widget_tall_row).apply {
      show(R.id.today_widget_row_divider, red && !first)
      icon(R.id.today_widget_row_icon, it.icon, red)
      setTextViewText(R.id.today_widget_row_name, it.name)
      text(R.id.today_widget_row_text, it.text)
      show(R.id.today_widget_row_check, it.done)
    }

  /** Rojo si se hizo algo; el de hoy lleva borde. */
  private fun day(it: WeekMark) = layout(R.layout.today_widget_week_mark).apply {
    text(R.id.today_widget_day_letter, if (it.today) "" else it.letter)
    text(R.id.today_widget_day_letter_today, if (it.today) it.letter else "")
    val done = it.mark == "check"
    val box = when {
      done -> if (it.today) R.drawable.today_widget_day_on_today else R.drawable.today_widget_day_on
      else -> if (it.today) R.drawable.today_widget_day_off_today else R.drawable.today_widget_day_off
    }
    setInt(R.id.today_widget_day_box, "setBackgroundResource", box)
    val icon = when (it.mark) {
      "check" -> R.drawable.today_widget_check
      "moon" -> R.drawable.today_widget_moon
      "skip" -> R.drawable.today_widget_skip
      else -> 0
    }
    setImageViewResource(R.id.today_widget_day_box, icon)
    val edge = px(if (it.mark == "skip") 7f else 9.5f)
    setViewPadding(R.id.today_widget_day_box, edge, edge, edge, edge)
  }

  private fun RemoteViews.then(then: Then?) {
    show(R.id.today_widget_then_box, then != null)
    if (then == null) return
    figure(R.id.today_widget_picture, then.picture)
    text(R.id.today_widget_then, then.name)
    text(R.id.today_widget_then_text, then.text)
    press(R.id.today_widget_play, then.play)
  }

  private fun RemoteViews.buttons() {
    val record = tall.buttons.find { it.isRecord }
    val others = tall.buttons.filter { !it.isRecord }
    press(R.id.today_widget_go_wide, record)
    setTextViewText(R.id.today_widget_go_text, record?.label ?: "")
    press(R.id.today_widget_other, others.getOrNull(0), words = true)
    press(R.id.today_widget_last, others.getOrNull(1), words = true)
    show(R.id.today_widget_buttons, tall.buttons.isNotEmpty())
  }

  /** El aire que sobra se reparte entre las partes que hay. Lo que viene va pegado a la semana. */
  private fun RemoteViews.gaps() {
    show(R.id.today_widget_gap_rows, tall.rows.isNotEmpty())
    show(R.id.today_widget_gap_outings, tall.outings.isNotEmpty())
    show(R.id.today_widget_gap_week, tall.week.isNotEmpty())
    show(R.id.today_widget_gap_pairs, tall.pairs.isNotEmpty() && tall.week.isEmpty())
    setViewPadding(R.id.today_widget_pairs_box, 0, if (tall.week.isEmpty()) 0 else px(13f), 0, 0)
    show(R.id.today_widget_gap_then, tall.then != null)
    show(R.id.today_widget_gap_buttons, tall.buttons.isNotEmpty())
  }

  private companion object {
    /** Lo que ocupa «km» al lado del título. */
    const val UNIT = 34f
  }
}
