package expo.modules.todaywidget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.widget.RemoteViews

/** El widget de Hoy: la tarjeta del día y, mientras se descansa o se graba una salida, el rojo con la cuenta. */
internal class TodayViews(context: Context) : WidgetViews(context) {
  private val live = WidgetContent.live(context)?.let { LiveViews(context, it) }
  private val rest = WidgetContent.rest(context)
  private val card = WidgetContent.today(context)
  private val views = card?.let { CardViews(context, it) }

  override fun of(fit: Fit): RemoteViews = when {
    live != null -> live.of(fit)
    rest != null -> if (fit.isTallest) restingTall(rest) else resting(fit, rest)
    else -> views?.of(fit) ?: closed(fit)
  }

  private fun resting(fit: Fit, rest: Rest): RemoteViews {
    val views = layout(
      when {
        fit.isBar -> if (fit.isNarrow) R.layout.today_widget_rest_small else R.layout.today_widget_rest_bar
        fit.isSquare -> R.layout.today_widget_rest_square
        else -> R.layout.today_widget_rest
      }
    )
    views.setOnClickPendingIntent(android.R.id.background, open(rest.url))
    views.count(rest)
    views.text(R.id.today_widget_next_name, if (fit.isWide && !fit.isBar) rest.line else rest.name)
    if (fit.isBar && fit.isNarrow) {
      views.show(R.id.today_widget_next_name, !fit.isLow)
      // Con la cuenta más pequeña cabe un nombre de dos renglones.
      views.size(R.id.today_widget_clock, if (fit.isLow) 35f else 31f)
      return views
    }
    views.text(R.id.today_widget_next_label, if (fit.isLow) "" else rest.next)
    views.setTextViewText(R.id.today_widget_skip, rest.skip)
    views.setOnClickPendingIntent(R.id.today_widget_skip, tellRest("SKIP", 0))
    if (fit.isBar) {
      views.setInt(R.id.today_widget_next_name, "setMaxLines", if (fit.isLow) 1 else 2)
      return views
    }
    views.setTextViewText(R.id.today_widget_label, rest.label)
    if (fit.isSquare) {
      views.size(R.id.today_widget_clock, if (fit.isTall) 42f else 38f)
      return views
    }
    views.size(R.id.today_widget_clock, if (!fit.isTall) 44f else if (fit.isWide) 55f else 51f)
    views.figure(R.id.today_widget_picture, if (fit.isWide) pictureOf(rest) else "")
    views.shift()
    // Con tres celdas no cabe la «s».
    val unit = if (fit.isWide) " s" else ""
    views.setTextViewText(R.id.today_widget_minus, "−$STEP_SEC$unit")
    views.setTextViewText(R.id.today_widget_plus, "+$STEP_SEC$unit")
    return views
  }

  /** Además, cuántas series lleva el que sigue y cuánto va del día. */
  private fun restingTall(rest: Rest): RemoteViews {
    val views = layout(R.layout.today_widget_rest_tall)
    views.setOnClickPendingIntent(android.R.id.background, open(rest.url))
    views.count(rest)
    views.setTextViewText(R.id.today_widget_label, rest.label)
    views.setTextViewText(R.id.today_widget_next_label, rest.next)
    views.setTextViewText(R.id.today_widget_next_name, rest.name)
    views.figure(R.id.today_widget_picture, pictureOf(rest))
    val tall = card?.tall
    val now = tall?.list?.find { it.now && it.name == rest.name }
    views.sets(now?.done ?: 0, now?.sets ?: 0, now = true, red = true)
    views.text(R.id.today_widget_next_set, now?.let { tall.then?.text } ?: "")
    views.show(R.id.today_widget_so_far_box, tall?.soFar != null)
    views.setTextViewText(R.id.today_widget_so_far_when, tall?.soFar?.on ?: "")
    views.setTextViewText(R.id.today_widget_so_far, tall?.soFar?.name ?: "")
    views.parts(tall?.parts ?: emptyList(), R.layout.today_widget_part_red)
    views.setTextViewText(R.id.today_widget_skip, rest.skip)
    views.setOnClickPendingIntent(R.id.today_widget_skip, tellRest("SKIP", 0))
    views.shift()
    return views
  }

  /** La cuenta hacia atrás, que lleva Android. */
  private fun RemoteViews.count(rest: Rest) {
    setChronometerCountDown(R.id.today_widget_clock, true)
    val base = SystemClock.elapsedRealtime() + rest.endsAt - System.currentTimeMillis()
    setChronometer(R.id.today_widget_clock, base, null, true)
  }

  private fun RemoteViews.shift() {
    setOnClickPendingIntent(R.id.today_widget_minus, tellRest("SHIFT", -STEP_SEC))
    setOnClickPendingIntent(R.id.today_widget_plus, tellRest("SHIFT", STEP_SEC))
  }

  /** La tarjeta de hoy ya sabe qué figura le va al que sigue. */
  private fun pictureOf(rest: Rest) = card?.bar?.takeIf { it.title == rest.name }?.picture ?: ""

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
