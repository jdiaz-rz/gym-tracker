package expo.modules.todaywidget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.widget.RemoteViews
import java.util.Calendar

/** El widget de Hoy: cuándo se dibuja. Qué muestra está en `WidgetViews`. */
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
      NEW_DAY, REST, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  override fun onDisabled(context: Context) {
    context.getSystemService(AlarmManager::class.java).cancel(newDay(context))
  }

  companion object {
    private const val NEW_DAY = "expo.modules.todaywidget.NEW_DAY"
    /** Empezó, cambió o terminó un descanso (`RestNow` en `modules/rest-alarm`). */
    private const val REST = "expo.modules.todaywidget.REST"

    /** Vuelve a dibujar los que estén puestos en la pantalla de inicio. */
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = manager.getAppWidgetIds(ComponentName(context, TodayWidget::class.java))
      if (ids.isEmpty()) return
      ids.forEach { draw(context, manager, it) }
      wakeAtMidnight(context)
    }

    private fun draw(context: Context, manager: AppWidgetManager, id: Int) {
      val views = WidgetViews(context)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        // Android escoge entre estos el que cabe, también mientras se cambia de tamaño.
        val bySize = Fit.entries.associate { SizeF(it.width, it.height) to views.of(it) }
        return manager.updateAppWidget(id, RemoteViews(bySize))
      }
      val size = manager.getAppWidgetOptions(id)
      val width = size.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
      val height = size.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0)
      val fit = Fit.entries.filter { it.width <= width && it.height <= height }.maxByOrNull { it.width * it.height }
      manager.updateAppWidget(id, views.of(fit ?: Fit.BAR))
    }

    /** Le pide al celular ponerlo en la pantalla de inicio: él pregunta dónde. Devuelve si sabe hacerlo. */
    fun pin(context: Context): Boolean {
      val manager = AppWidgetManager.getInstance(context) ?: return false
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !manager.isRequestPinAppWidgetSupported) return false
      return manager.requestPinAppWidget(ComponentName(context, TodayWidget::class.java), null, null)
    }

    private fun newDay(context: Context): PendingIntent =
      PendingIntent.getBroadcast(context, 0, Intent(context, TodayWidget::class.java).setAction(NEW_DAY), WidgetViews.FLAGS)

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
