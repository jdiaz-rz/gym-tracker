package expo.modules.restalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.os.Build
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import org.json.JSONObject

/** Los avisos que se quedan a la vista y cambian solos, también en la pantalla bloqueada. No suenan ni vibran. */
internal object LiveNotice {
  private const val CHANNEL = "en-vivo"
  private const val REST_ID = 7303
  private const val STEPS = 1000

  /** La cuenta del descanso. La lleva Android: no gasta ni necesita que la app siga abierta. */
  fun rest(context: Context, live: JSONObject, endsAt: Long, url: String) {
    val left = endsAt - System.currentTimeMillis()
    if (left <= 0) return
    createChannel(context, live.getString("channel"))
    val views = { layout: Int ->
      viewsOf(context, layout, live.getString("title"), live.getString("body")).apply {
        setViewVisibility(R.id.live_clock, View.VISIBLE)
        setChronometerCountDown(R.id.live_clock, true)
        setChronometer(R.id.live_clock, SystemClock.elapsedRealtime() + left, null, true)
      }
    }
    val notice = noticeOf(context, CHANNEL, live.getString("label"), url, views)
      // Si nadie alcanza a quitarlo, se va solo al terminar.
      .setTimeoutAfter(left)
      .build()
    RestAlarm.post(context, REST_ID, notice)
  }

  fun cancelRest(context: Context) = context.getSystemService(NotificationManager::class.java).cancel(REST_ID)

  /**
   * Los números de la salida, en el aviso fijo que ya pone el GPS: así no quedan dos. Sin ese aviso no se muestra nada,
   * y por eso nunca queda uno suelto al terminar.
   */
  fun outing(context: Context, live: JSONObject) {
    val fixed = context.getSystemService(NotificationManager::class.java).activeNotifications
      .find { it.notification.flags and Notification.FLAG_FOREGROUND_SERVICE != 0 } ?: return
    val channel = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) fixed.notification.channelId else CHANNEL
    val part = live.optDouble("part", -1.0)
    val views = { layout: Int ->
      viewsOf(context, layout, "", live.getString("body")).apply {
        setViewVisibility(R.id.live_amount, View.VISIBLE)
        setTextViewText(R.id.live_amount, live.getString("amount"))
        setViewVisibility(R.id.live_time, View.VISIBLE)
        val base = SystemClock.elapsedRealtime() - live.getLong("movingMs")
        setChronometer(R.id.live_time, base, live.getString("line"), live.getBoolean("running"))
        if (layout == R.layout.live_big && part >= 0) {
          setViewVisibility(R.id.live_bar, View.VISIBLE)
          setProgressBar(R.id.live_bar, STEPS, (part * STEPS).toInt(), false)
        }
      }
    }
    val notice = noticeOf(context, channel, live.getString("label"), live.getString("url"), views)
      .setCategory(NotificationCompat.CATEGORY_WORKOUT)
      .build()
    RestAlarm.post(context, fixed.id, notice)
  }

  /** Todo escondido menos los textos que haya: cada aviso muestra lo suyo. */
  private fun viewsOf(context: Context, layout: Int, title: String, body: String) =
    RemoteViews(context.packageName, layout).apply {
      for (id in listOf(R.id.live_clock, R.id.live_amount, R.id.live_time)) setViewVisibility(id, View.GONE)
      for ((id, text) in listOf(R.id.live_title to title, R.id.live_body to body)) {
        setTextViewText(id, text)
        setViewVisibility(id, if (text.isEmpty()) View.GONE else View.VISIBLE)
      }
    }

  private fun noticeOf(context: Context, channel: String, label: String, url: String, views: (Int) -> RemoteViews) =
    NotificationCompat.Builder(context, channel)
      .setSmallIcon(R.drawable.rest_alarm_logo)
      .setColor(RestAlarm.ACCENT)
      .setSubText(label)
      .setStyle(NotificationCompat.DecoratedCustomViewStyle())
      .setCustomContentView(views(R.layout.live_small))
      .setCustomBigContentView(views(R.layout.live_big))
      .setContentIntent(RestAlarm.openApp(context, url))
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setShowWhen(false)
      .setOngoing(true)
      .setOnlyAlertOnce(true)

  /** Importancia normal: con menos, algunos celulares lo esconden en la pantalla bloqueada. */
  private fun createChannel(context: Context, name: String) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val channel = NotificationChannel(CHANNEL, name, NotificationManager.IMPORTANCE_DEFAULT).apply {
      setSound(null, null)
      enableVibration(false)
      setShowBadge(false)
      lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
    }
    context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
  }
}
