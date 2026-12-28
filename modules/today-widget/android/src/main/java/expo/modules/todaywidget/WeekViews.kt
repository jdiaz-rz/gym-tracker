package expo.modules.todaywidget

import android.content.Context
import android.widget.RemoteViews

/** El widget de Tu semana: los deportes de cada día y, cuando ya se hizo todo, la semana en rojo. */
internal class WeekViews(context: Context) : WidgetViews(context) {
  private val week = WidgetContent.week(context)

  override fun of(fit: Fit): RemoteViews = when {
    week == null -> closed(fit)
    fit.isBar -> if (fit.isNarrow) small(fit, week) else bar(week)
    fit.isSquare -> square(week)
    else -> big(week)
  }.apply { setOnClickPendingIntent(android.R.id.background, open("gym://todo")) }

  private fun big(week: Week): RemoteViews {
    val views = layout(R.layout.today_widget_week)
    views.text(R.id.today_widget_title, week.title)
    views.text(R.id.today_widget_text, week.count)
    views.show(R.id.today_widget_check, week.isComplete)
    views.fill(R.id.today_widget_week, week.days) { box(R.layout.today_widget_week_day, it, week.isComplete) }
    return views
  }

  private fun square(week: Week): RemoteViews {
    val views = layout(R.layout.today_widget_week_square)
    val all = week.isComplete
    views.show(R.id.today_widget_done, all)
    views.sports(R.id.today_widget_icons, if (all) week.sports.take(2) else emptyList())
    views.text(R.id.today_widget_complete, if (all) week.title else "")
    views.text(R.id.today_widget_label, if (all) "" else week.title)
    views.show(R.id.today_widget_number, !all)
    views.setTextViewText(R.id.today_widget_title, week.number)
    views.setTextViewText(R.id.today_widget_text, week.unit)
    views.sports(R.id.today_widget_sports, if (all) emptyList() else week.sports.take(3))
    views.fill(R.id.today_widget_week, week.days) { mini(R.layout.today_widget_week_mini, it, all) }
    return views
  }

  private fun bar(week: Week): RemoteViews {
    val views = layout(R.layout.today_widget_week_bar)
    views.show(R.id.today_widget_check, week.isComplete)
    views.show(R.id.today_widget_number, !week.isComplete)
    views.setTextViewText(R.id.today_widget_title, week.number)
    views.setTextViewText(R.id.today_widget_text, week.unit)
    views.fill(R.id.today_widget_week, week.days) { box(R.layout.today_widget_week_box, it, week.isComplete) }
    return views
  }

  private fun small(fit: Fit, week: Week): RemoteViews {
    val views = layout(R.layout.today_widget_week_small)
    views.show(R.id.today_widget_check, week.isComplete)
    views.setTextViewText(R.id.today_widget_title, if (week.isComplete) week.short else week.count)
    views.fill(R.id.today_widget_week, if (fit.isLow) emptyList() else week.days) {
      mini(R.layout.today_widget_week_mini_low, it, week.isComplete)
    }
    return views
  }

  private fun RemoteViews.sports(id: Int, sports: List<String>) = fill(id, sports) {
    layout(R.layout.today_widget_mark_big).apply { icon(R.id.today_widget_mark, it) }
  }

  /** Un día en un cuadrito: rojo si se hizo algo. */
  private fun mini(id: Int, day: Day, all: Boolean) = layout(id).apply {
    val outlined = day.today && !all
    val box = when {
      day.active -> if (outlined) R.drawable.today_widget_mini_on_today else R.drawable.today_widget_mini_on
      else -> if (outlined) R.drawable.today_widget_mini_off_today else R.drawable.today_widget_mini_off
    }
    setImageViewResource(R.id.today_widget_day_box, box)
    letter(day)
  }

  /** Un día con sus deportes. La raya es uno que ya pasó sin entrenar; el cuadro vacío, uno que falta. */
  private fun box(id: Int, day: Day, all: Boolean) = layout(id).apply {
    val red = all && day.active
    val box = when {
      red -> R.drawable.today_widget_box_done
      day.today && !all -> R.drawable.today_widget_box_today
      day.icons.isEmpty() -> R.drawable.today_widget_box_empty
      else -> R.drawable.today_widget_box
    }
    setInt(R.id.today_widget_day_box, "setBackgroundResource", box)
    icon(R.id.today_widget_day_icon, if (day.missed) "dash" else day.icons.getOrElse(0) { "" }, red)
    icon(R.id.today_widget_day_icon_two, day.icons.getOrElse(1) { "" }, red)
    letter(day)
  }

  private fun RemoteViews.letter(day: Day) {
    text(R.id.today_widget_day_letter, if (day.today) "" else day.letter)
    text(R.id.today_widget_day_letter_today, if (day.today) day.letter else "")
  }
}
