package expo.modules.restalarm

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.ProcessLifecycleOwner

/** Los dos avisos de un descanso: se programan como alarmas de reloj, que Android no retrasa para ahorrar batería. */
internal object RestAlarm {
  const val WARN = 1
  const val END = 2
  private const val CHANNEL = "descanso"
  private const val NOTIFICATION_ID = 7301
  private const val SPLIT_CHANNEL = "salidas"
  private const val SPLIT_NOTIFICATION_ID = 7302
  const val ACCENT = 0xFF761414.toInt()

  /** El que está vibrando por un descanso, para poder callarlo. */
  private var ringing: Vibrator? = null
  private var ringingUntil = 0L

  fun createChannel(context: Context, name: String, id: String = CHANNEL) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java)
    // Vibramos nosotros: Android no deja vibrar a las notificaciones con el celular en silencio.
    val channel = NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH).apply {
      setSound(null, null)
      enableVibration(false)
      lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
    }
    manager.createNotificationChannel(channel)
    // Canales de versiones anteriores de la app.
    listOf("descanso-aviso", "descanso-fin").forEach(manager::deleteNotificationChannel)
  }

  /** Devuelve si el aviso quedó a la hora exacta. */
  fun schedule(context: Context, kind: Int, alert: RestAlert): Boolean {
    val alarms = context.getSystemService(AlarmManager::class.java)
    val at = alert.at.toLong()
    val intent = Intent(context, RestAlarmReceiver::class.java)
      .putExtra("kind", kind)
      .putExtra("title", alert.title)
      .putExtra("body", alert.body)
      .putExtra("url", alert.url)
      .putExtra("pattern", alert.pattern.map { it.toLong() }.toLongArray())
    val fire = PendingIntent.getBroadcast(context, kind, intent, FLAGS)
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    if (exact) {
      alarms.setAlarmClock(AlarmManager.AlarmClockInfo(at, openApp(context, alert.url)), fire)
    } else {
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire)
    }
    return exact
  }

  fun cancel(context: Context) {
    val alarms = context.getSystemService(AlarmManager::class.java)
    for (kind in listOf(WARN, END)) {
      alarms.cancel(PendingIntent.getBroadcast(context, kind, Intent(context, RestAlarmReceiver::class.java), FLAGS))
    }
    NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
    RestNow.clear(context)
    hush()
  }

  /** Deja de vibrar por el descanso; si vibra por otra cosa, no se toca. */
  private fun hush() {
    if (SystemClock.elapsedRealtime() < ringingUntil) ringing?.cancel()
    ringing = null
  }

  /** Vibra por un descanso, hasta que se acabe o se atienda. */
  fun ring(context: Context, pattern: LongArray) {
    ringing = vibrate(context, pattern)
    ringingUntil = SystemClock.elapsedRealtime() + pattern.sum()
  }

  /** El aviso de un kilómetro: sale ya, con la app a la vista solo vibra. */
  fun announce(context: Context, channelName: String, alert: RestAlert) {
    vibrate(context, alert.pattern.map { it.toLong() }.toLongArray())
    if (isInFront()) return
    createChannel(context, channelName, SPLIT_CHANNEL)
    notify(context, alert.title, alert.body, alert.url, SPLIT_CHANNEL, SPLIT_NOTIFICATION_ID)
  }

  fun isInFront(): Boolean =
    ProcessLifecycleOwner.get().lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)

  /** El aviso final reemplaza al de "quedan 10 s", para no llenar la lista. */
  fun notify(
    context: Context,
    title: String,
    body: String,
    url: String,
    channel: String = CHANNEL,
    id: Int = NOTIFICATION_ID
  ) {
    val notification = NotificationCompat.Builder(context, channel)
      .setSmallIcon(R.drawable.rest_alarm_logo)
      .setColor(ACCENT)
      .setContentTitle(title)
      .setContentText(body)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setContentIntent(openApp(context, url))
      .setAutoCancel(true)
      .build()
    post(context, id, notification)
  }

  /** La muestra, si hay permiso de notificaciones. */
  fun post(context: Context, id: Int, notification: Notification) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
      ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
    ) {
      return
    }
    NotificationManagerCompat.from(context).notify(id, notification)
  }

  /** Vibra como una alarma: también con el celular en silencio y con la app en segundo plano. */
  fun vibrate(context: Context, pattern: LongArray): Vibrator? {
    if (pattern.isEmpty()) return null
    val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      context.getSystemService(VibratorManager::class.java).defaultVibrator
    } else {
      context.getSystemService(Vibrator::class.java)
    }
    val audio = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
    when {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU -> vibrator.vibrate(
        VibrationEffect.createWaveform(pattern, -1),
        VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM)
      )
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ->
        @Suppress("DEPRECATION")
        vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1), audio)
      else ->
        @Suppress("DEPRECATION")
        vibrator.vibrate(pattern, -1, audio)
    }
    return vibrator
  }

  /** Abre la app en la pantalla de `url` o, si va vacía, donde se había quedado. */
  fun openApp(context: Context, url: String): PendingIntent? =
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      if (url.isNotEmpty()) it.setAction(Intent.ACTION_VIEW).setData(Uri.parse(url))
      PendingIntent.getActivity(context, 0, it, FLAGS)
    }

  private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
}
