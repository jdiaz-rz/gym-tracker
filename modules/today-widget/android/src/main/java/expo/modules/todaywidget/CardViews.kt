package expo.modules.todaywidget

import android.content.Context
import android.graphics.Typeface
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.StyleSpan
import android.widget.RemoteViews

/** Una tarjeta: el día terminado, un descanso, un día saltado o la salida. Roja si toca grabar. */
internal class CardViews(context: Context, private val card: Card) : WidgetViews(context) {
  private val red = card.red
  private val done = card.icon == "check"
  private val route by lazy { card.route?.let { route -> picture { route.draw(context, 100f, 120f, 4f) } } }
  private val smallRoute by lazy { card.route?.let { route -> picture { route.draw(context, 40f, 46f, 3f) } } }
  private val whole by lazy { card.body?.let { body -> picture { body.whole(context, it, 140f) } } }
  private val smallWhole by lazy { card.body?.let { body -> picture { body.whole(context, it, 118f) } } }
  private val tall by lazy { card.body?.let { body -> picture { body.tall(context, it, 108f) } } }
  private val bust by lazy { card.body?.let { body -> picture { body.half(context, it, 76f, 62f) } } }

  override fun of(fit: Fit): RemoteViews = when {
    fit == Fit.SQUARE -> square()
    // Con poco alto se lee mejor en un renglón que apretado.
    fit.isBar || fit == Fit.SHORT || fit == Fit.SMALL_SQUARE -> bar(fit)
    else -> big(fit)
  }.apply { setOnClickPendingIntent(android.R.id.background, open(card.url)) }

  private fun big(fit: Fit): RemoteViews {
    val views = layout(if (red) R.layout.today_widget_due else R.layout.today_widget_card)
    val isTallBody = card.body?.isTall == true
    val art = when {
      card.route != null -> route
      card.body == null -> null
      isTallBody -> if (fit.isWide) tall else null
      fit.isWide -> whole
      // Con tres celdas solo cabe si el nombre va en dos renglones: un descanso muestra la luna.
      else -> if (done) smallWhole else null
    }
    val besides = when {
      art == null -> if (card.icon == "check" && card.rows.isEmpty()) 0f else 44f
      card.route != null || isTallBody -> 116f
      fit.isWide -> 112f
      else -> 98f
    }
    views.picture(R.id.today_widget_art, art)
    views.setViewPadding(R.id.today_widget_art, 0, if (isTallBody) 0 else px(if (card.route != null) 24f else 14f), 0, 0)
    views.setViewPadding(R.id.today_widget_head, 0, 0, px(besides), 0)
    views.icon(R.id.today_widget_icon, if (art != null || done) "" else card.icon, red)
    views.show(R.id.today_widget_check, done && card.rows.isNotEmpty())
    views.show(R.id.today_widget_check_small, done && card.rows.isEmpty())
    if (red) views.setImageViewResource(R.id.today_widget_deco, decoOf(card.icon))

    val room = fit.width - 32f - besides
    val long = card.big.title.length > SHORT_TITLE
    val sp = shrunk(card.big.title, if (long) 25f else 30f, room)
    val oneLine = !card.big.title.contains('\n') && fitsLine(card.big.title, sp, room)
    // Angosto y con el cuerpo al lado no cabe todo lo que se hizo.
    val narrow = art != null && !fit.isWide
    views.text(R.id.today_widget_label, if (narrow) card.square.label else card.big.label)
    views.size(R.id.today_widget_label, if (red && !fit.isWide) 13f else 14f)
    views.title(card.big.title, sp, if (oneLine) 1 else 2)
    views.setInt(R.id.today_widget_text, "setMaxLines", if (oneLine && fit.isTall) 2 else 1)
    views.text(R.id.today_widget_text, if (narrow) card.barSmall else withStrong(card.big.text))

    views.fill(R.id.today_widget_rows, card.rows) {
      layout(R.layout.today_widget_card_row).apply {
        icon(R.id.today_widget_row_icon, it.icon)
        setTextViewText(R.id.today_widget_row_name, it.name)
        // Con tres celdas, «26 series, 1 h» no deja leer el nombre.
        setTextViewText(R.id.today_widget_row_text, if (fit.isWide) it.text else it.text.substringBefore(", "))
      }
    }
    // Lo que viene, con su figura si queda lugar; si no, en un renglón.
    val then = card.then
    val twoLines = then != null && !isTallBody && card.rows.isEmpty() && !narrow && (oneLine || fit.isTall)
    views.show(R.id.today_widget_divider, card.rows.isNotEmpty())
    views.show(R.id.today_widget_later, twoLines)
    if (twoLines) {
      views.figure(R.id.today_widget_picture, if (red) "" else then.picture)
      views.text(R.id.today_widget_when, then.on)
      views.text(R.id.today_widget_then, then.name)
    }
    views.text(R.id.today_widget_line, if (twoLines) "" else then?.line ?: card.line)
    views.show(R.id.today_widget_progress_box, card.parts.isNotEmpty())
    views.text(R.id.today_widget_progress, card.progressText)
    views.parts(card.parts, red)
    views.play()
    return views
  }

  private fun square(): RemoteViews {
    val views = layout(if (red) R.layout.today_widget_due_square else R.layout.today_widget_card_square)
    val art = if (card.route != null) smallRoute else bust
    val both = card.rows.isNotEmpty()
    val moon = card.icon == "moon"
    // «Saltaste Pecho/Espalda» pide tres renglones, y ahí ya no cabe el cuerpo.
    val threeLines = moon && card.square.title.length > LONG_SQUARE_TITLE
    val hasBody = card.body?.isTall == true && !threeLines
    views.picture(R.id.today_widget_art, art)
    views.setViewPadding(R.id.today_widget_art, 0, px(if (card.route != null) 14f else 6f), 0, 0)
    views.icon(R.id.today_widget_icon, if (done || hasBody) "" else card.icon, red)
    // Con la luna no va el cuerpo: dicen lo mismo y no caben los dos.
    if (moon && !hasBody) views.show(R.id.today_widget_art, false)
    views.show(R.id.today_widget_check, both)
    views.show(R.id.today_widget_check_small, done && !both)
    if (red) views.setImageViewResource(R.id.today_widget_deco, decoOf(card.icon))
    views.fill(R.id.today_widget_icons, card.rows) {
      layout(R.layout.today_widget_card_icon).apply { icon(R.id.today_widget_row_icon, it.icon) }
    }
    views.text(R.id.today_widget_label, card.square.label)
    val sp = if (threeLines) 19f else if (card.square.title.length > SHORT_SQUARE_TITLE) 21f else 28f
    views.title(card.square.title, sp, if (threeLines) 3 else 2)
    views.text(R.id.today_widget_text, card.square.text)
    // En la roja lo de abajo es el botón.
    val then = card.then.takeIf { !red }
    views.show(R.id.today_widget_divider, then != null)
    views.show(R.id.today_widget_later, then != null)
    views.text(R.id.today_widget_when, then?.on ?: "")
    views.text(R.id.today_widget_then, then?.name ?: "")
    views.show(R.id.today_widget_progress_box, !red && card.parts.isNotEmpty())
    views.text(R.id.today_widget_progress, card.progressShort)
    views.parts(card.parts, red)
    views.show(R.id.today_widget_record_row, card.playUrl.isNotEmpty())
    views.setTextViewText(R.id.today_widget_record, card.playLabel)
    views.play()
    return views
  }

  private fun bar(fit: Fit): RemoteViews {
    val views = layout(if (red) R.layout.today_widget_due_bar else R.layout.today_widget_card_bar)
    val narrow = fit.isNarrowBar || fit.isSquare
    views.show(R.id.today_widget_check, done)
    views.icon(R.id.today_widget_icon, if (done) "" else card.icon, red)
    views.title(if (narrow && card.barShort.isNotEmpty()) card.barShort else card.barTitle, 16f, if (narrow && fit != Fit.BAR) 2 else 1)
    views.text(R.id.today_widget_text, if (narrow) card.barSmall else card.barText)
    val side = card.barSide.takeIf { fit.isLongBar }
    views.show(R.id.today_widget_side, side != null)
    views.text(R.id.today_widget_when, side?.on ?: "")
    views.text(R.id.today_widget_then, side?.name ?: "")
    val rests = card.icon == "moon" && !narrow
    views.figure(R.id.today_widget_picture, if (rests && card.sport.isEmpty()) card.then?.picture ?: "" else "")
    views.icon(R.id.today_widget_sport, if (rests) card.sport else "")
    views.play()
    // Tan angosto no cabe el botón: todo el widget lo hace.
    if (narrow) views.show(R.id.today_widget_play, false)
    return views
  }

  private fun RemoteViews.play() {
    show(R.id.today_widget_play, card.playUrl.isNotEmpty())
    if (card.playUrl.isEmpty()) return
    setContentDescription(R.id.today_widget_play, card.playLabel)
    setOnClickPendingIntent(R.id.today_widget_play, open(card.playUrl))
  }

  /** Con varias palabras, la letra baja hasta que quepa la más larga («Saltaste Pecho/Espalda»). */
  private fun shrunk(title: String, sp: Float, room: Float): Float {
    val words = title.split(' ', '\n')
    if (words.size < 2) return sp
    val longest = words.maxBy { it.length }
    return listOf(sp, 23f, 21f, 19f).firstOrNull { it <= sp && fitsLine(longest, it, room) } ?: sp
  }

  private fun withStrong(text: String): CharSequence {
    if (card.strong.isEmpty()) return text
    return SpannableStringBuilder(text)
      .append(card.strong, StyleSpan(Typeface.BOLD), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
  }

  private companion object {
    /** Un nombre más corto que esto va más grande. */
    const val SHORT_TITLE = 9
    const val SHORT_SQUARE_TITLE = 8
    const val LONG_SQUARE_TITLE = 18
  }
}
