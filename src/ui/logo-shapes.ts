// El logo de Fortka en un lienzo de 100×100, copiado del tablero «Fortka, el logo completo». Lo usan la app
// (`logo.tsx`) y `scripts/generate-icons.js`. Son tres niveles: hoy (rojo), ayer (blanco) y donde empezaste (gris).

/** Una cara: contorno, dónde empieza y termina su degradado, y sus dos colores. */
export type Face = { d: string; from: number; to: number; colors: readonly [string, string] };

const face = (d: string, from: number, to: number, a: string, b: string): Face => ({ d, from, to, colors: [a, b] });

/** El principal, de 40 px en adelante: cuatro caras por nivel. */
export const LOGO: readonly Face[][] = [
  [
    face('M50 3L6.8 38.7L19.9 72.6L15.7 42.5L50 13.8Z', 3, 73, '#e8483f', '#7d1212'),
    face('M50 24.6L50 13.8L15.7 42.5L19.9 72.6L24.6 46.2Z', 14, 73, '#a3241f', '#560b0b'),
    face('M50 3L50 13.8L84.3 42.5L80.1 72.6L93.2 38.7Z', 14, 73, '#a3241f', '#560b0b'),
    face('M50 24.6L75.4 46.2L80.1 72.6L84.3 42.5L50 13.8Z', 14, 73, '#7d1a16', '#3a0505'),
  ],
  [
    face('M50 28.8L28.4 47.6L31.2 83.8L33.1 54L50 39.4Z', 29, 84, '#ffffff', '#a2a2a2'),
    face('M50 50L50 39.4L33.1 54L31.2 83.8L37.8 60.3Z', 39, 84, '#a5a5a5', '#565656'),
    face('M50 28.8L50 39.4L66.9 54L68.8 83.8L71.6 47.6Z', 29, 84, '#bdbdbd', '#6f6f6f'),
    face('M50 50L62.2 60.3L68.8 83.8L66.9 54L50 39.4Z', 39, 84, '#8c8c8c', '#474747'),
  ],
  [
    face('M50 54.7L41.1 64.1L50 64.1Z', 55, 64, '#dddddd', '#7a7a7a'),
    face('M50 54.7L50 64.1L58.9 64.1Z', 39, 84, '#a5a5a5', '#565656'),
    face('M50 97L50 64.1L41.1 64.1Z', 39, 84, '#8c8c8c', '#474747'),
    face('M50 97L58.9 64.1L50 64.1Z', 64, 97, '#7c7c7c', '#3f3f3f'),
  ],
];

/** El chico, para menos de 40 px: menos caras y más aire. */
export const LOGO_SMALL: readonly Face[][] = [
  [
    face('M50 3L7.5 37.3L20.2 73.5L28.3 44.6L50 25.6Z', 3, 74, '#e8483f', '#7d1212'),
    face('M50 3L50 25.6L71.7 44.6L79.8 73.5L92.5 37.3Z', 3, 74, '#a3241f', '#560b0b'),
  ],
  [
    face('M50 31.9L32.8 46.8L33.7 86.2L41 59.9L50 52.7Z', 32, 86, '#ffffff', '#a2a2a2'),
    face('M50 31.9L50 52.7L59 59.9L66.3 86.2L67.2 46.8Z', 32, 86, '#bdbdbd', '#6f6f6f'),
  ],
  [
    face('M50 59L43.7 68.1L50 97Z', 59, 97, '#dddddd', '#7a7a7a'),
    face('M50 59L50 97L56.3 68.1Z', 59, 97, '#8c8c8c', '#474747'),
  ],
];

/** De un solo color, para los avisos de Android y los iconos con el color del celular. */
export const LOGO_MONO =
  'M50 2.8L7.4 37.3L20.2 73.9L28.4 44.6L50 25.8L71.6 44.6L79.8 73.9L92.6 37.3Z' +
  'M50 31.8L32.7 46.8L33.7 86.8L41.1 60L50 52.9L58.9 60L66.3 86.8L67.3 46.8Z' +
  'M50 58.9L43.5 68.1L50 97.6L56.5 68.1Z';
