package expo.modules.todaywidget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.util.DisplayMetrics
import androidx.core.graphics.PathParser
import org.json.JSONArray
import org.json.JSONObject

/** Un dibujo de ese tamaño en dp, que se ve igual en cualquier pantalla. */
private fun bitmapOf(context: Context, width: Float, height: Float, draw: Canvas.() -> Unit): Bitmap {
  // Con más de esto no se ve mejor y pesa más de lo que un widget puede llevar.
  val dp = minOf(context.resources.displayMetrics.density, 2.5f)
  val bitmap = Bitmap.createBitmap((width * dp).toInt(), (height * dp).toInt(), Bitmap.Config.ARGB_8888)
  bitmap.density = (dp * DisplayMetrics.DENSITY_DEFAULT).toInt()
  Canvas(bitmap).run {
    // El lienzo ya escala por su cuenta si la densidad no es la suya: aquí todo va en dp.
    density = Bitmap.DENSITY_NONE
    scale(dp, dp)
    draw()
  }
  return bitmap
}

/** El cuerpo encendido, con los trazos y los tonos de la app (`src/domain/body-2d.ts`). */
internal class Body(private val figure: JSONObject, body: JSONObject) {
  private val lit = body.getJSONArray("lit").strings()
  private val dim = body.getJSONArray("dim").strings()
  private val top = body.getDouble("top").toFloat()

  private val view = figure.getJSONObject("view")
  private val axis = view.getDouble("axis").toFloat()
  private val left = view.getDouble("x").toFloat()
  private val across = view.getDouble("width").toFloat()
  private val down = view.getDouble("height").toFloat()

  /** De frente y de espaldas, de la cintura para arriba o de la cadera para abajo. `width`: el de cada lado. */
  fun half(context: Context, dark: Boolean, width: Float, gap: Float): Bitmap =
    both(context, dark, width, HALF * width / across, gap, top)

  /** De frente y de espaldas, hasta los pies. */
  fun whole(context: Context, dark: Boolean, width: Float): Bitmap =
    both(context, dark, width, down * width / across, GAP, view.getDouble("y").toFloat())

  private fun both(context: Context, dark: Boolean, width: Float, height: Float, gap: Float, y: Float): Bitmap =
    bitmapOf(context, width * 2 + gap, height) {
      for ((i, back) in listOf(false, true).withIndex()) {
        save()
        translate(i * (width + gap), 0f)
        clipRect(0f, 0f, width, height)
        side(back, dark, width / across, y)
        restore()
      }
    }

  private fun Canvas.side(back: Boolean, dark: Boolean, scale: Float, y: Float) {
    save()
    scale(scale, scale)
    translate(-left, -y)
    val theme = if (dark) "dark" else "light"
    val on = figure.getJSONObject("lit")
    val soft = figure.getJSONObject("dim").getJSONObject(theme)
    val off = figure.getJSONObject("off").getJSONObject(theme)
    val pieces = figure.getJSONArray(if (back) "back" else "front").objects()
    val half = pieces.filter { it.optString("hair") != "whole" }
    // Solo está dibujada una mitad: la otra es la misma al revés.
    for (mirrored in listOf(false, true)) {
      save()
      if (mirrored) scale(-1f, 1f, axis, 0f)
      half.forEach {
        val muscle = it.optString("muscle")
        piece(it, if (muscle in lit) on else if (muscle in dim) soft else off)
      }
      restore()
    }
    pieces.filter { it.optString("hair") == "whole" }.forEach { piece(it, off) }
    restore()
  }

  private fun Canvas.piece(piece: JSONObject, tones: JSONObject) {
    path(piece, "d", Color.parseColor(tones.getString("base")))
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
    const val GAP = 4f
    /** El alto que se ve de medio cuerpo, en unidades del dibujo. */
    const val HALF = 180f
    /** El pelo va un poco más claro, como en `body-flat.tsx`. */
    const val HAIR = 0x2BFFFFFF
    const val HAIR_LIGHT = 0x24FFFFFF
  }
}

/** El dibujo de una salida: tramos con sus puntos en un cuadro de 0 a 1000 (`outlineOf`). */
internal class Route(private val spans: List<JSONArray>) {
  fun draw(context: Context, width: Float, height: Float): Bitmap =
    bitmapOf(context, width, height) {
      val stroke = if (width > 90f) 4f else 3f
      val points = spans.map { span -> List(span.length() / 2) { span.getInt(it * 2) to span.getInt(it * 2 + 1) } }
      val across = maxOf(points.flatten().maxOf { it.first }, 1)
      val down = maxOf(points.flatten().maxOf { it.second }, 1)
      val scale = minOf((width - stroke) / across, (height - stroke) / down)
      translate((width - across * scale) / 2, (height - down * scale) / 2)
      val pen = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = stroke
        strokeJoin = Paint.Join.ROUND
        strokeCap = Paint.Cap.ROUND
        color = context.getColor(R.color.today_widget_accent)
      }
      for (span in points) {
        val path = Path()
        span.forEachIndexed { i, (x, y) ->
          if (i == 0) path.moveTo(x * scale, y * scale) else path.lineTo(x * scale, y * scale)
        }
        drawPath(path, pen)
      }
    }
}
