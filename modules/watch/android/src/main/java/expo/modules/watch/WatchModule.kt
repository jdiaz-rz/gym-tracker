package expo.modules.watch

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.health.connect.HealthConnectManager
import android.os.Build
import expo.modules.interfaces.permissions.Permissions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Con su nombre corto en `index.ts`. */
private val PERMISSIONS = mapOf(
  "entrenos" to "android.permission.health.READ_EXERCISE",
  "pulso" to "android.permission.health.READ_HEART_RATE",
  "calorias" to "android.permission.health.READ_TOTAL_CALORIES_BURNED",
  "distancia" to "android.permission.health.READ_DISTANCE",
  "pasos" to "android.permission.health.READ_STEPS"
)

class WatchModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  private fun granted() =
    PERMISSIONS.filterValues { context.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }.keys

  override fun definition() = ModuleDefinition {
    Name("Watch")

    // Desde Android 14 los datos de salud son parte del sistema; antes eran otra app.
    Constant("available") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE }

    Function("granted") { granted().toList() }

    AsyncFunction("ask") { promise: Promise ->
      Permissions.askForPermissionsWithPermissionsManager(
        appContext.permissions,
        promise,
        *PERMISSIONS.values.toTypedArray()
      )
    }

    // Abre Samsung Health; false si no está instalada.
    Function("openSamsungHealth") {
      val open = context.packageManager.getLaunchIntentForPackage("com.sec.android.app.shealth")
      if (open != null) context.startActivity(open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      open != null
    }

    // La pantalla de Android donde se dan y se quitan estos permisos.
    Function("manage") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        context.startActivity(
          Intent(HealthConnectManager.ACTION_MANAGE_HEALTH_PERMISSIONS)
            .putExtra(Intent.EXTRA_PACKAGE_NAME, context.packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
      }
    }

    AsyncFunction("read") Coroutine { from: Double, to: Double ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return@Coroutine emptyList()
      WorkoutReader(context, granted()).read(from.toLong(), to.toLong())
    }
  }
}
