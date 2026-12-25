package expo.modules.gymdownloads

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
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

    // Desde Android 10 una app puede dejar archivos en Descargas y en la galería sin permisos.
    Constant("available") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q }

    AsyncFunction("save") { name: String, mimeType: String, text: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw IOException("Android 10+")
      save(
        MediaStore.Downloads.EXTERNAL_CONTENT_URI,
        Environment.DIRECTORY_DOWNLOADS,
        name,
        mimeType,
        text.toByteArray(Charsets.UTF_8)
      )
    }

    AsyncFunction("saveImage") { name: String, base64: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw IOException("Android 10+")
      save(
        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
        "${Environment.DIRECTORY_PICTURES}/Fortka",
        name,
        "image/png",
        Base64.decode(base64, Base64.DEFAULT)
      )
    }
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun save(place: Uri, folder: String, name: String, mimeType: String, bytes: ByteArray): String {
    val resolver = context.contentResolver
    val values = ContentValues().apply {
      put(MediaStore.MediaColumns.DISPLAY_NAME, name)
      put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
      put(MediaStore.MediaColumns.RELATIVE_PATH, folder)
      put(MediaStore.MediaColumns.IS_PENDING, 1)
    }
    val uri = resolver.insert(place, values) ?: throw IOException("insert")
    try {
      val stream = resolver.openOutputStream(uri) ?: throw IOException("open")
      stream.use { it.write(bytes) }
      // Hasta aquí el archivo no se ve; así nunca queda a la vista una copia a medias.
      resolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
    } catch (e: Exception) {
      resolver.delete(uri, null, null)
      throw e
    }
    return resolver.query(uri, arrayOf(MediaStore.MediaColumns.DISPLAY_NAME), null, null, null)
      ?.use { if (it.moveToFirst()) it.getString(0) else null } ?: name
  }
}
