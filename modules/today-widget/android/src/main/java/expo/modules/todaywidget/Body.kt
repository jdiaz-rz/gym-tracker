package expo.modules.todaywidget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import androidx.core.graphics.PathParser
import org.json.JSONObject

/** El cuerpo del día, con los trazos y los tonos de la app (`src/domain/body-2d.ts`). */
internal class Body(private val figure: JSONObject, body: JSONObject) {
  private val pieces = figure.getJSONArray(if (body.getBoolean("back")) "back" else "front").objects()
  private val lit = body.getJSONArray("lit").let { m -> List(m.length(), m::getString).toSet() }
  private val top = body.getDouble("top").toFloat()

  /** Ocupa todo el ancho y se corta abajo donde se acabe el alto. */
  fun draw(context: Context, dark: Boolean): Bitmap {
    // Con más de esto no se ve mejor y pesa más de lo que un widget puede llevar.
    val dp = minOf(context.resources.displayMetrics.density, 2.5f)
    val bitmap = Bitmap.createBitmap((WIDTH * dp).toInt(), (HEIGHT * dp).toInt(), Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    val view = figure.getJSONObject("view")
    val scale = bitmap.width / view.getDouble("width").toFloat()
    canvas.scale(scale, scale)
    canvas.translate(-view.getDouble("x").toFloat(), -top)
    val off = figure.getJSONObject(if (dark) "dark" else "light")
    val on = figure.getJSONObject("lit")
    val half = pieces.filter { it.optString("hair") != "whole" }
    // Solo está dibujada una mitad: la otra es la misma al revés.
    for (mirrored in listOf(false, true)) {
      canvas.save()
      if (mirrored) canvas.scale(-1f, 1f, view.getDouble("axis").toFloat(), 0f)
      half.forEach { canvas.piece(it, if (it.optString("muscle") in lit) on else off) }
      canvas.restore()
    }
    pieces.filter { it.optString("hair") == "whole" }.forEach { canvas.piece(it, off) }
    return bitmap
  }

  private fun Canvas.piece(piece: JSONObject, tones: JSONObject) {
    val base = Color.parseColor(tones.getString("base"))
    path(piece, "d", base)
    if (piece.optString("hair").isNotEmpty()) {
      path(piece, "d", HAIR)
      path(piece, "light", HAIR_LIGHT)
    } else {
      path(piece, "light", Color.parseColor(tones.getString("light")))
      path(piece, "shade", Color.parseColor(tones.getString("shade")))
    }
  }

  private fun Canvas.path(piece: JSONObject, key: String, color: Int) {
    val d = piece.optString(key)
    if (d.isEmpty()) return
    drawPath(PathParser.createPathFromPathData(d), Paint(Paint.ANTI_ALIAS_FLAG).also { it.color = color })
  }

  private companion object {
    /** En dp, lo mismo que mide en los diseños (`today_widget_body`). */
    const val WIDTH = 100
    const val HEIGHT = 84
    /** El pelo va un poco más claro, como en `body-flat.tsx`. */
    const val HAIR = 0x2BFFFFFF
    const val HAIR_LIGHT = 0x24FFFFFF
  }
}
