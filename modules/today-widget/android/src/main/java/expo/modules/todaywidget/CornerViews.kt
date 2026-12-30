package expo.modules.todaywidget

import android.content.Context
import android.widget.RemoteViews

/** Lo que va arriba a la derecha de una tarjeta: el cuerpo, el recorrido o un icono. */
internal abstract class CornerViews(context: Context, protected val card: Card) : WidgetViews(context) {
  protected val red = card.red.isNotEmpty()
  /** Los dibujos de cada tamaño: varios tamaños comparten el mismo. */
  private val drawn = HashMap<Corner, Picture?>()

  /** Pone lo de arriba a la derecha y dice cuánto ancho ocupa. */
  protected fun RemoteViews.corner(corner: Corner?, fit: Fit): Float {
    val picture = corner?.let { drawn.getOrPut(it) { draw(it) } }
    picture(R.id.today_widget_art, picture)
    val icon = if (corner == null || picture != null) "" else corner.what
    val size = corner?.size ?: 0f
    val top = if (size >= 44f) 12f else 16f
    iconIn(R.id.today_widget_corner, icon, CORNER, size, red, px(EDGE), px(if (fit.isTall) top else top - 4f))
    if (corner == null) return 0f
    if (picture == null) return size + 8f
    setInt(R.id.today_widget_art, "setImageAlpha", if (card.faded) FADED else 255)
    val (right, down) = when {
      fit.isSquare -> 12f to 12f
      corner.what == ROUTE -> if (fit.isWide) 18f to 26f else 14f to 18f
      corner.what == WHOLE -> 14f to if (fit.isWide) 20f else 18f
      else -> EDGE to 16f
    }
    setViewPadding(R.id.today_widget_art, 0, px(if (fit.isTall) down else down - 6f), px(right), 0)
    return (if (corner.what == ROUTE) size else 2 * size + 4f) + right - EDGE + 8f
  }

  private fun draw(corner: Corner): Picture? = when (corner.what) {
    HALF -> card.body?.let { body -> picture { body.half(context, it, corner.size, if (corner.size < 44f) 2f else 4f) } }
    WHOLE -> card.body?.let { body -> picture { body.whole(context, it, corner.size) } }
    ROUTE -> card.route?.let { route -> picture { route.draw(context, corner.size, corner.size * 1.115f) } }
    else -> null
  }

  protected companion object {
    const val HALF = "busto"
    const val WHOLE = "cuerpo"
    const val ROUTE = "recorrido"
    const val EDGE = 16f
    /** El cuadro de `today_widget_panel` donde va un icono. */
    const val CORNER = 80f
    const val FADED = 150
  }
}
