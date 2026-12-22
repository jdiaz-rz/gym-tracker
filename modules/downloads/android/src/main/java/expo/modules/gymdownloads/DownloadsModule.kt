package expo.modules.gymdownloads

import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.annotation.RequiresApi
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException

class DownloadsModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("GymDownloads")

    // Desde Android 10 una app puede dejar archivos en Descargas sin permisos.
    Constant("available") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q }

    AsyncFunction("save") { name: String, mimeType: String, text: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw IOException("Android 10+")
      save(name, mimeType, text)
    }
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun save(name: String, mimeType: String, text: String): String {
    val resolver = context.contentResolver
    val values = ContentValues().apply {
      put(MediaStore.Downloads.DISPLAY_NAME, name)
      put(MediaStore.Downloads.MIME_TYPE, mimeType)
      put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
      put(MediaStore.Downloads.IS_PENDING, 1)
    }
    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: throw IOException("insert")
    try {
      val stream = resolver.openOutputStream(uri) ?: throw IOException("open")
      stream.use { it.write(text.toByteArray(Charsets.UTF_8)) }
      // Hasta aquí el archivo no se ve; así nunca queda a la vista una copia a medias.
      resolver.update(uri, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null)
    } catch (e: Exception) {
      resolver.delete(uri, null, null)
      throw e
    }
    return resolver.query(uri, arrayOf(MediaStore.Downloads.DISPLAY_NAME), null, null, null)
      ?.use { if (it.moveToFirst()) it.getString(0) else null } ?: name
  }
}
