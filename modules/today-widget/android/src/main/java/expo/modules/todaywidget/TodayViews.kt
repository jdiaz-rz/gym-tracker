package expo.modules.todaywidget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.widget.RemoteViews

/** El widget de Hoy: la tarjeta del día y, mientras se descansa, el rojo con la cuenta. */
internal class TodayViews(context: Context) : WidgetViews(context) {
  private val rest = WidgetContent.rest(context)
  private val card = WidgetContent.today(context)
  private val views = card?.let { CardViews(context, it) }

  override fun of(fit: Fit): RemoteViews = if (rest != null) resting(fit, rest) else views?.of(fit) ?: closed(fit)

  private fun resting(fit: Fit, rest: Rest): RemoteViews {
    val views = layout(
      when {
        fit.isBar -> if (fit.isNarrow) R.layout.today_widget_rest_small else R.layout.today_widget_rest_bar
        fit.isSquare -> R.layout.today_widget_rest_square
        else -> R.layout.today_widget_rest
      }
    )
    views.setOnClickPendingIntent(android.R.id.background, open(rest.url))
    views.setChronometerCountDown(R.id.today_widget_clock, true)
    val base = SystemClock.elapsedRealtime() + rest.endsAt - System.currentTimeMillis()
    views.setChronometer(R.id.today_widget_clock, base, null, true)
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
    // La tarjeta de hoy ya sabe qué figura le va al que sigue.
    val picture = card?.bar?.takeIf { fit.isWide && it.title == rest.name }?.picture ?: ""
    views.figure(R.id.today_widget_picture, picture)
    views.setOnClickPendingIntent(R.id.today_widget_minus, tellRest("SHIFT", -STEP_SEC))
    views.setOnClickPendingIntent(R.id.today_widget_plus, tellRest("SHIFT", STEP_SEC))
    // Con tres celdas no cabe la «s».
    val unit = if (fit.isWide) " s" else ""
    views.setTextViewText(R.id.today_widget_minus, "−$STEP_SEC$unit")
    views.setTextViewText(R.id.today_widget_plus, "+$STEP_SEC$unit")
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
