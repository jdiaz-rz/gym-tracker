package expo.modules.todaywidget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar

/** El widget de Hoy: lo que toca, cuántas series van y qué sigue. */
class TodayWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    ids.forEach { draw(context, manager, it) }
    wakeAtMidnight(context)
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    draw(context, manager, id)
  }

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      NEW_DAY, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  override fun onDisabled(context: Context) {
    context.getSystemService(AlarmManager::class.java).cancel(newDay(context))
  }

  companion object {
    private const val NEW_DAY = "expo.modules.todaywidget.NEW_DAY"
    private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    /** Desde este alto (dp) caben también la línea de arriba y nombres en dos renglones. */
    private const val TALL = 100f
    /** Desde este ancho (dp) caben «Hoy» y las series en el mismo renglón. */
    private const val WIDE = 180f

    /** Vuelve a dibujar los que estén puestos en la pantalla de inicio. */
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = manager.getAppWidgetIds(ComponentName(context, TodayWidget::class.java))
      if (ids.isEmpty()) return
      ids.forEach { draw(context, manager, it) }
      wakeAtMidnight(context)
    }

    private fun draw(context: Context, manager: AppWidgetManager, id: Int) {
      val face = WidgetContent.today(context)
      val views = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        // Android escoge entre estos el que cabe, también mientras se cambia de tamaño.
        RemoteViews(
          listOf(110f to 40f, WIDE to 40f, 110f to TALL, WIDE to TALL).associate { (width, height) ->
            SizeF(width, height) to viewsFor(context, face, width >= WIDE, height >= TALL)
          }
        )
      } else {
        val size = manager.getAppWidgetOptions(id)
        val width = size.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, WIDE.toInt())
        val height = size.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, TALL.toInt())
        viewsFor(context, face, width >= WIDE, height >= TALL)
      }
      manager.updateAppWidget(id, views)
    }

    private fun viewsFor(context: Context, face: Face, wide: Boolean, tall: Boolean): RemoteViews =
      RemoteViews(context.packageName, R.layout.today_widget).apply {
        // Angosto, las series van en lugar de «Hoy».
        val label = if (wide || face.count.isEmpty()) face.label else face.count
        setTextViewText(R.id.today_widget_label, label)
        setTextViewText(R.id.today_widget_count, if (wide) face.count else "")
        setTextViewText(R.id.today_widget_title, face.title)
        setTextViewText(R.id.today_widget_text, face.text)
        setProgressBar(R.id.today_widget_bar, maxOf(face.total, 1), face.done, false)
        setInt(R.id.today_widget_title, "setMaxLines", if (tall) 2 else 1)
        setInt(R.id.today_widget_text, "setMaxLines", if (tall) 2 else 1)
        show(R.id.today_widget_top, tall && label.isNotEmpty())
        show(R.id.today_widget_bar, tall && face.total > 0)
        show(R.id.today_widget_text, face.text.isNotEmpty())
        openToday(context)?.let { setOnClickPendingIntent(android.R.id.background, it) }
      }

    private fun RemoteViews.show(id: Int, on: Boolean) = setViewVisibility(id, if (on) View.VISIBLE else View.GONE)

    private fun openToday(context: Context): PendingIntent? =
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        it.setAction(Intent.ACTION_VIEW).setData(Uri.parse("gym://hoy"))
        PendingIntent.getActivity(context, 0, it, FLAGS)
      }

    private fun newDay(context: Context): PendingIntent =
      PendingIntent.getBroadcast(context, 0, Intent(context, TodayWidget::class.java).setAction(NEW_DAY), FLAGS)

    /** Cambia al otro día sin despertar el celular: si está dormido, lo hace al encenderse la pantalla. */
    private fun wakeAtMidnight(context: Context) {
      val midnight = Calendar.getInstance().apply {
        add(Calendar.DAY_OF_YEAR, 1)
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 5)
      }
      context.getSystemService(AlarmManager::class.java).set(AlarmManager.RTC, midnight.timeInMillis, newDay(context))
    }
  }
}
