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

/** Cuándo se dibuja un widget. Qué muestra cada uno está en sus `WidgetViews`. */
abstract class DayWidget : AppWidgetProvider() {
  internal abstract fun views(context: Context): WidgetViews

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    ids.forEach { draw(context, manager, it) }
    wakeAtMidnight(context)
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    draw(context, manager, id)
  }

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      NEW_DAY, REST, OUTING, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  override fun onDisabled(context: Context) {
    context.getSystemService(AlarmManager::class.java).cancel(newDay(context))
  }

  /** Vuelve a dibujar los que estén puestos en la pantalla de inicio. */
  private fun refresh(context: Context) {
    val manager = AppWidgetManager.getInstance(context) ?: return
    val ids = manager.getAppWidgetIds(ComponentName(context, javaClass))
    if (ids.isEmpty()) return
    ids.forEach { draw(context, manager, it) }
    wakeAtMidnight(context)
  }

  private fun draw(context: Context, manager: AppWidgetManager, id: Int) {
    val views = views(context)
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

  private fun newDay(context: Context): PendingIntent =
    PendingIntent.getBroadcast(context, 0, Intent(context, javaClass).setAction(NEW_DAY), WidgetViews.FLAGS)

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

  companion object {
    private const val NEW_DAY = "expo.modules.todaywidget.NEW_DAY"
    /** Empezó, cambió o terminó un descanso (`RestNow` en `modules/rest-alarm`). */
    private const val REST = "expo.modules.todaywidget.REST"
    /** Avanzó o terminó una grabación (`OutingNow` en `modules/rest-alarm`). */
    private const val OUTING = "expo.modules.todaywidget.OUTING"

    /** Con los nombres que usa la app. */
    private val ALL = mapOf("hoy" to TodayWidget(), "semana" to WeekWidget(), "salida" to OutingWidget())

    fun refreshAll(context: Context) = ALL.values.forEach { it.refresh(context) }

    /** Le pide al celular ponerlo en la pantalla de inicio: él pregunta dónde. Devuelve si sabe hacerlo. */
    fun pin(context: Context, which: String): Boolean {
      val widget = ALL[which] ?: return false
      val manager = AppWidgetManager.getInstance(context) ?: return false
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !manager.isRequestPinAppWidgetSupported) return false
      return manager.requestPinAppWidget(ComponentName(context, widget.javaClass), null, null)
    }
  }
}

class TodayWidget : DayWidget() {
  override fun views(context: Context): WidgetViews = TodayViews(context)
}

class WeekWidget : DayWidget() {
  override fun views(context: Context): WidgetViews = WeekViews(context)
}

class OutingWidget : DayWidget() {
  override fun views(context: Context): WidgetViews = OutingViews(context)
}
