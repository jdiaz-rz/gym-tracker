package expo.modules.todaywidget

/** Lo que cabe en un tamaño, en dp. Los diseños están en `res/layout`. */
internal enum class Fit(val width: Float, val height: Float, val nameLines: Int = 1) {
  /** Un renglón. Angosto no cabe el botón, y todo el widget hace lo mismo. */
  BAR(110f, 40f),
  TALL_BAR(110f, 76f, nameLines = 2),
  WIDE_BAR(230f, 40f),
  WIDE_TALL_BAR(230f, 76f, nameLines = 2),
  /** Aquí además cabe lo que viene después. */
  LONG_BAR(300f, 40f),
  LONG_TALL_BAR(300f, 76f, nameLines = 2),
  /** Dos celdas de ancho: qué toca y por dónde va. */
  SMALL_SQUARE(110f, 100f),
  SQUARE(110f, 156f),
  /** El nombre y lo que sigue, sin lo demás. */
  SHORT(230f, 100f),
  FULL(230f, 156f),
  FULL_WITH_BODY(300f, 156f),
  TALL(230f, 180f, nameLines = 2),
  TALL_WITH_BODY(300f, 180f, nameLines = 2);

  val isNarrowBar get() = this == BAR || this == TALL_BAR
  val isLongBar get() = this == LONG_BAR || this == LONG_TALL_BAR
  val isBar get() = height < 100f
  val isSquare get() = this == SMALL_SQUARE || this == SQUARE
  val hasBody get() = this == SQUARE || this == FULL_WITH_BODY || this == TALL_WITH_BODY
  val isTall get() = height >= 180f
  val isWide get() = width >= 300f
}
