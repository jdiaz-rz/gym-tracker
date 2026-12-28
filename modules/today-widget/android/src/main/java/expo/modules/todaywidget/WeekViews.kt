package expo.modules.todaywidget

import android.content.Context
import android.widget.RemoteViews

/** El widget de Tu semana: los deportes de cada día y, cuando ya se hizo todo, la semana en rojo. */
internal class WeekViews(context: Context) : WidgetViews(context) {
  private val week = WidgetContent.week(context)

  override fun of(fit: Fit): RemoteViews = when {
    week == null -> closed(fit)
    fit == Fit.SQUARE -> square(week)
    fit.isBar || fit == Fit.SHORT || fit == Fit.SMALL_SQUARE -> bar(fit, week)
    else -> big(week)
  }.apply { setOnClickPendingIntent(android.R.id.background, open("gym://todo")) }

  private fun big(week: Week): RemoteViews {
    val views = layout(R.layout.today_widget_week)
    views.text(R.id.today_widget_title, if (week.isComplete) week.completeTitle else week.title)
    views.text(R.id.today_widget_text, week.completeText)
    views.text(R.id.today_widget_count, if (week.isComplete) "" else week.count)
    views.show(R.id.today_widget_check, week.isComplete)
    views.fill(R.id.today_widget_week, week.days) { box(R.layout.today_widget_week_day, it, letter = true) }
    return views
  }

  private fun square(week: Week): RemoteViews {
    val views = layout(R.layout.today_widget_week_square)
    val all = week.isComplete
    views.show(R.id.today_widget_check, all)
    views.sports(R.id.today_widget_icons, if (all) week.sports.take(2) else emptyList())
    views.text(R.id.today_widget_label, if (all) "" else week.title)
    views.show(R.id.today_widget_number, !all)
    views.setTextViewText(R.id.today_widget_title, week.number)
    // Junto al número no caben más de tres, y tres van más pequeños.
    views.sports(R.id.today_widget_sports, if (all) emptyList() else week.sports.take(3))
    views.text(R.id.today_widget_text, if (all) "" else week.unit)
    views.text(R.id.today_widget_complete, week.completeTitle)
    views.fill(R.id.today_widget_week, week.days) {
      layout(R.layout.today_widget_week_mini).apply {
        val outlined = it.today && !all
        val box = when {
          it.active -> if (outlined) R.drawable.today_widget_mini_on_today else R.drawable.today_widget_mini_on
          else -> if (outlined) R.drawable.today_widget_mini_off_today else R.drawable.today_widget_mini_off
        }
        setImageViewResource(R.id.today_widget_day_box, box)
        setTextViewText(R.id.today_widget_day_letter, it.letter)
      }
    }
    return views
  }

  private fun bar(fit: Fit, week: Week): RemoteViews {
    val views = layout(R.layout.today_widget_week_bar)
    val narrow = fit.isNarrowBar || fit.isSquare
    val all = week.isComplete
    views.show(R.id.today_widget_check, all)
    views.show(R.id.today_widget_number, !all)
    views.setTextViewText(R.id.today_widget_title, week.number)
    // Angosto no caben los días: el número con sus palabras completas.
    views.setTextViewText(R.id.today_widget_text, if (narrow) week.unit else week.shortUnit)
    views.text(R.id.today_widget_complete, if (narrow) week.completeTitle else "")
    views.fill(R.id.today_widget_week, if (narrow) emptyList() else week.days) {
      box(R.layout.today_widget_week_box, it, letter = false)
    }
    return views
  }

  private fun RemoteViews.sports(id: Int, sports: List<String>) = fill(id, sports) {
    layout(if (sports.size > 2) R.layout.today_widget_card_icon_small else R.layout.today_widget_card_icon).apply { icon(R.id.today_widget_row_icon, it) }
  }

  private fun box(id: Int, day: Day, letter: Boolean) = layout(id).apply {
    val red = week!!.isComplete && day.active
    val box = when {
      red -> R.drawable.today_widget_box_done
      day.today && !week.isComplete -> R.drawable.today_widget_box_today
      day.icons.isEmpty() -> R.drawable.today_widget_box_empty
      else -> R.drawable.today_widget_box
    }
    setInt(R.id.today_widget_day_box, "setBackgroundResource", box)
    icon(R.id.today_widget_day_icon, day.icons.getOrElse(0) { "" }, red)
    icon(R.id.today_widget_day_icon_two, day.icons.getOrElse(1) { "" }, red)
    if (letter) setTextViewText(R.id.today_widget_day_letter, day.letter)
  }
}
