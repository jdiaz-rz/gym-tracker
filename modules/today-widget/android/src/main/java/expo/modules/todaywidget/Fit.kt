package expo.modules.todaywidget

/** Lo que cabe en un tamaño, en dp: Android escoge el más grande que entra. No puede haber más de 16. */
internal enum class Fit(val width: Float, val height: Float) {
  /** Una fila. Con dos celdas de ancho todo el widget hace lo mismo, y muy angosta no cabe el botón. */
  BAR(110f, 40f),
  TALL_BAR(110f, 76f),
  ROOMY_BAR(140f, 76f),
  WIDE_BAR(230f, 40f),
  WIDE_TALL_BAR(230f, 76f),
  /** Aquí además cabe lo que viene después. */
  LONG_BAR(300f, 40f),
  LONG_TALL_BAR(300f, 76f),
  /** Dos filas, con dos, tres o cuatro celdas de ancho. */
  LOW_SQUARE(110f, 160f),
  SQUARE(140f, 160f),
  TALL_SQUARE(140f, 180f),
  MEDIUM(230f, 160f),
  TALL_MEDIUM(230f, 180f),
  WIDE(300f, 160f),
  TALL_WIDE(300f, 180f),
  WIDEST(320f, 180f),
  /** Cuatro filas: solo el de Hoy tiene más que decir. */
  TALLEST(300f, 360f);

  /** Con menos alto que dos filas se lee mejor en un renglón que apretado. */
  val isBar get() = height < 160f
  val isLow get() = this == BAR || this == WIDE_BAR || this == LONG_BAR
  val isNarrow get() = width < 230f
  val isWide get() = width >= 300f
  val isSquare get() = isNarrow && !isBar
  val isTall get() = height >= 180f
  val isTallest get() = this == TALLEST
}
