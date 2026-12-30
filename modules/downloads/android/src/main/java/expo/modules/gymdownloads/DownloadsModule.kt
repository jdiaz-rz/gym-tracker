package expo.modules.gymdownloads

import android.content.ContentUris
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

private const val AUTO_PREFIX = "fortka-auto-"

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

    // La copia automática: una por día en Descargas/Fortka, y se borran las de días más viejos.
    AsyncFunction("saveAuto") { name: String, text: String, keep: Int ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) throw IOException("Android 10+")
      saveAuto(name, text, keep)
    }

    // Todas las automáticas, al borrar los datos de la app. Devuelve cuántas borró.
    AsyncFunction("eraseAuto") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) 0 else eraseAuto()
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
  private fun saveAuto(name: String, text: String, keep: Int): String {
    val resolver = context.contentResolver
    val place = MediaStore.Downloads.EXTERNAL_CONTENT_URI
    val folder = "${Environment.DIRECTORY_DOWNLOADS}/Fortka/"
    // Primero queda la nueva, con otro nombre si ya hay una de hoy; solo después se borra algo.
    val day = name.removeSuffix(".json")
    val first = if (autoFiles(folder).any { it.day == day }) "$day-b.json" else name
    val saved = save(place, folder, first, "application/json", text.toByteArray(Charsets.UTF_8))
    val all = autoFiles(folder)
    val fresh = all.filter { it.name == saved }.maxByOrNull { it.id } ?: return saved
    val days = all.map { it.day }.distinct().sortedDescending().take(keep)
    for (file in all) {
      if (file.id == fresh.id || (file.day != day && file.day in days)) continue
      resolver.delete(ContentUris.withAppendedId(place, file.id), null, null)
    }
    if (saved == name) return saved
    return try {
      val uri = ContentUris.withAppendedId(place, fresh.id)
      resolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.DISPLAY_NAME, name) }, null, null)
      name
    } catch (e: Exception) {
      // Se queda con el otro nombre: sigue siendo la de hoy.
      saved
    }
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun eraseAuto(): Int = autoFiles("${Environment.DIRECTORY_DOWNLOADS}/Fortka/").sumOf {
    val uri = ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, it.id)
    context.contentResolver.delete(uri, null, null)
  }

  private class AutoFile(val id: Long, val name: String) {
    /** "fortka-auto-2026-12-27", sin lo que siga. */
    val day: String get() = name.take(AUTO_PREFIX.length + 10)
  }

  /** Solo las que creó esta app y con el nombre de las automáticas: nunca las que guardó la persona. */
  @RequiresApi(Build.VERSION_CODES.Q)
  private fun autoFiles(folder: String): List<AutoFile> {
    val columns = arrayOf(MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME)
    val where = "${MediaStore.MediaColumns.RELATIVE_PATH} = ? AND ${MediaStore.MediaColumns.OWNER_PACKAGE_NAME} = ?" +
      " AND ${MediaStore.MediaColumns.DISPLAY_NAME} LIKE ?"
    val args = arrayOf(folder, context.packageName, "$AUTO_PREFIX%")
    val files = mutableListOf<AutoFile>()
    context.contentResolver.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, columns, where, args, null)?.use {
      while (it.moveToNext()) files.add(AutoFile(it.getLong(0), it.getString(1)))
    }
    return files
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
