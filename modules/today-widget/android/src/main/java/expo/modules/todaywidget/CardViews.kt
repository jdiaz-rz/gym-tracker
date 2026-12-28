package expo.modules.todaywidget

import android.content.Context
import android.widget.RemoteViews

/** Una tarjeta, con lo que `Card` dice para cada tamaño. Roja si queda algo por hacer hoy además del gimnasio. */
internal class CardViews(context: Context, private val card: Card) : WidgetViews(context) {
  private val red = card.red.isNotEmpty()
  /** Los dibujos de cada tamaño: varios tamaños comparten el mismo. */
  private val drawn = HashMap<Corner, Picture?>()

  override fun of(fit: Fit): RemoteViews = if (fit.isBar) line(fit) else panel(fit)

  private fun line(fit: Fit): RemoteViews {
    val line = if (fit.isNarrow) card.small else card.bar
    val views = layout(if (red) R.layout.today_widget_due_bar else R.layout.today_widget_card_bar)
    if (red) views.deco(if (fit.isNarrow) "" else card.red)
    views.iconIn(R.id.today_widget_icon, line.icon, LINE_ICON, sizeOf(line.icon), red)
    views.figure(R.id.today_widget_picture, line.picture)
    views.setTextViewText(R.id.today_widget_title, breakable(line.title))
    // Un nombre largo va en dos renglones; en dos celdas y con el icono al lado, solo si no dice nada más.
    val twoLines = !fit.isLow && (!fit.isNarrow || line.icon.isEmpty() || line.text.isEmpty())
    views.setInt(R.id.today_widget_title, "setMaxLines", if (twoLines) 2 else 1)
    views.text(R.id.today_widget_text, line.text)
    // Con lo que viene al lado queda poco ancho.
    views.setInt(R.id.today_widget_text, "setMaxLines", if (!fit.isLow && fit.isWide && line.side != null) 2 else 1)
    val side = line.side.takeIf { fit.isWide }
    views.show(R.id.today_widget_side, side != null)
    views.text(R.id.today_widget_when, side?.on ?: "")
    views.text(R.id.today_widget_then, side?.name ?: "")
    // El botón con su palabra solo cabe a lo ancho: si no, va el redondo.
    val wide = line.button.takeIf { fit.isWide }
    val round = line.play ?: line.button.takeIf { wide == null }
    views.press(R.id.today_widget_go, wide, words = true)
    views.press(R.id.today_widget_play, round.takeIf { !fit.isNarrow || fit == Fit.ROOMY_BAR })
    views.parts(if (fit.isLow || fit.isNarrow) emptyList() else line.parts, R.layout.today_widget_part_low)
    val url = if (fit.isNarrow) round?.url ?: card.url else card.url
    views.setOnClickPendingIntent(android.R.id.background, open(url))
    return views
  }

  private fun panel(fit: Fit): RemoteViews {
    val panel = if (fit.isWide) card.wide else if (fit.isNarrow) card.square else card.medium
    val views = layout(if (red) R.layout.today_widget_due else R.layout.today_widget_card)
    views.setOnClickPendingIntent(android.R.id.background, open(card.url))
    if (red) views.deco(card.red)
    // Con poco alto se aprieta entre las partes, y la letra queda igual.
    val edge = px(if (fit.isTall) EDGE else LOW_EDGE)
    views.setViewPadding(R.id.today_widget_panel, px(EDGE), edge, px(EDGE), edge)
    val beside = views.corner(panel.corner, fit)
    views.head(panel, fit, beside)

    views.fill(R.id.today_widget_figures, panel.figures) { (n, unit) ->
      layout(R.layout.today_widget_figure).apply {
        setTextViewText(R.id.today_widget_figure, n)
        setTextViewText(R.id.today_widget_figure_unit, unit)
      }
    }
    views.fill(R.id.today_widget_rows, panel.rows) {
      layout(R.layout.today_widget_card_row).apply {
        icon(R.id.today_widget_row_icon, it.icon)
        setTextViewText(R.id.today_widget_row_name, it.name)
        text(R.id.today_widget_row_text, if (fit.isWide) it.text else "")
        text(R.id.today_widget_row_under, if (fit.isWide) "" else it.text)
      }
    }

    views.show(R.id.today_widget_divider, panel.divider)
    views.text(R.id.today_widget_line, panel.line)
    views.text(R.id.today_widget_line_bold, panel.lineBold)
    views.show(R.id.today_widget_line_box, panel.line.isNotEmpty() || panel.lineBold.isNotEmpty())
    views.size(R.id.today_widget_line, if (red) 13f else 14f)
    views.parts(panel.parts, if (red) R.layout.today_widget_part_red else R.layout.today_widget_part)
    views.text(R.id.today_widget_under, panel.under)
    views.then(panel, fit)

    // «Grabar» va a la derecha de lo de abajo; si no hay nada, ocupa todo el ancho.
    val record = panel.buttons.find { it.isRecord }
    val others = panel.buttons.filter { !it.isRecord }
    val isBeside = record != null && fit.isWide && (panel.then != null || panel.parts.isNotEmpty())
    val foot = panel.then != null || panel.parts.isNotEmpty() || panel.line.isNotEmpty() || panel.lineBold.isNotEmpty()
    views.show(R.id.today_widget_foot, foot)
    // Un cuerpo entero llega hasta abajo; un recorrido, no.
    val isLong = fit.isWide && panel.corner?.what == WHOLE
    val hasButtons = panel.buttons.isNotEmpty() && !isBeside
    views.setViewPadding(R.id.today_widget_foot, 0, 0, if (isLong) px(beside) else 0, if (hasButtons) px(10f) else 0)
    views.press(R.id.today_widget_go, record.takeIf { isBeside }, words = true)
    val below = record.takeIf { !isBeside }
    views.press(R.id.today_widget_go_wide, below)
    views.setTextViewText(R.id.today_widget_go_text, below?.label ?: "")
    views.press(R.id.today_widget_other, others.getOrNull(0).takeIf { below == null }, words = true)
    views.press(R.id.today_widget_last, if (below == null) others.getOrNull(1) else others.getOrNull(0), words = true)
    views.show(R.id.today_widget_buttons, hasButtons)
    return views
  }

  private fun RemoteViews.head(panel: Panel, fit: Fit, beside: Float) {
    val alone = panel.label.isEmpty()
    fill(R.id.today_widget_marks, panel.marks) {
      layout(if (alone && it != "check") R.layout.today_widget_mark_big else R.layout.today_widget_mark).apply {
        // Sobre rojo el chulo va sin círculo.
        if (red && it == "check") setImageViewResource(R.id.today_widget_mark, R.drawable.today_widget_check)
        else icon(R.id.today_widget_mark, it)
      }
    }
    text(R.id.today_widget_label, panel.label)
    // En el cuadrado, lo de la derecha solo acompaña al primer renglón.
    val aside = if (fit.isSquare) 0f else beside
    setViewPadding(R.id.today_widget_head, 0, 0, px(aside), 0)
    val gap = if (fit.isTall) panel.gap else panel.gap * LOW_GAP
    setViewPadding(R.id.today_widget_title, 0, px(gap), 0, 0)
    title(panel.title, panel.size, fit.width - 2 * EDGE - aside)
    text(R.id.today_widget_strong, panel.strong)
    size(R.id.today_widget_strong, if (fit.isWide) 18f else if (fit.isSquare) 15f else 17f)
    text(R.id.today_widget_text, panel.text)
    // Lo que falta después del gimnasio se tiene que leer.
    size(R.id.today_widget_text, if (red && panel.marks.isNotEmpty()) 16f else 14f)
  }

  /** Lo que sigue: el próximo ejercicio con su botón, o el próximo día. */
  private fun RemoteViews.then(panel: Panel, fit: Fit) {
    val then = panel.then
    show(R.id.today_widget_then_box, then != null)
    if (then == null) return
    val gap = if (panel.parts.isEmpty()) 0f else if (fit.isTall && !fit.isSquare) 15f else 10f
    setViewPadding(R.id.today_widget_then_box, 0, px(gap), 0, 0)
    figure(R.id.today_widget_picture, then.picture)
    text(R.id.today_widget_when, then.on)
    text(R.id.today_widget_then, breakable(then.name))
    val isShort = fit.isSquare && then.play != null
    setInt(R.id.today_widget_then, "setMaxLines", if (isShort || (fit.isTall && !fit.isSquare)) 2 else 1)
    size(R.id.today_widget_then, if (isShort) 14f else if (fit.isSquare) 15f else 16f)
    text(R.id.today_widget_then_text, then.text)
    press(R.id.today_widget_play, then.play)
  }

  /** Pone lo de arriba a la derecha y dice cuánto ancho ocupa. */
  private fun RemoteViews.corner(corner: Corner?, fit: Fit): Float {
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

  private fun sizeOf(icon: String) = if (icon == "check" || icon == "skip") 37f else 40f

  private companion object {
    const val HALF = "busto"
    const val WHOLE = "cuerpo"
    const val ROUTE = "recorrido"
    const val EDGE = 16f
    const val LOW_EDGE = 11f
    const val LOW_GAP = 0.4f
    /** Los cuadros de `today_widget_row` y `today_widget_panel` donde van los iconos. */
    const val LINE_ICON = 42f
    const val CORNER = 80f
    const val FADED = 150
  }
}
