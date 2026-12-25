// El cuerpo plano de Progreso, de frente y de espalda: los trazos del mapa muscular del diseño de Julián, partidos
// por músculo. Solo está la mitad que cae a la izquierda del dibujo; la otra es la misma al revés (eje en x = 100).
import type { Muscle } from './anatomy';

/** Un músculo o parte del cuerpo, con las caras que reciben luz y las que quedan en sombra: dan el volumen. */
export type FlatPiece = {
  muscle: Muscle | null;
  d: string;
  light: string;
  shade: string;
  /** Pelo: va más claro y encima de todo. `whole` se dibuja una sola vez, sin espejo. */
  hair?: 'half' | 'whole';
};
/** Las de más abajo en la lista se dibujan encima. */
export type FlatSide = FlatPiece[];

/** Cuadro en el que cabe un lado del cuerpo. */
export const FLAT_VIEW = { x: 26, y: 4, width: 148, height: 412, axis: 100 } as const;

// En el diseño el hombro es una sola pieza, y la espalda también: el hombro lateral y la espalda media se pintan
// encima, dentro de ellas.
export const FLAT_FRONT: FlatSide = [
  { muscle: null, d: 'M100 8L88 14L84 30L89 46L96 54L100 54Z', light: '', shade: '' },
  { muscle: 'trapecio', d: 'M99 60L91 58L88 69L66 79L99 83Z', light: 'M88 69L66 79L99 83Z', shade: '' },
  {
    muscle: 'deltoide_anterior',
    d: 'M64 80L49 83L40 95L38 112L45 121L60 107L67 93Z',
    light: 'M64 80L49 83L40 95L55 98Z',
    shade: 'M45 121L60 107L67 93L55 98Z',
  },
  {
    muscle: 'deltoide_lateral',
    d: 'M55 81.8L49 83L40 95L38 112L45 121L50 100Z',
    light: 'M54.3 81.94L49 83L40 95L50.68 97.14Z',
    shade: '',
  },
  {
    muscle: 'pecho',
    d: 'M70 83L98 87L98 121L83.2 128L67.5 121L61 108L68 96Z',
    light: 'M70 83L98 87L80 105L68 96Z',
    shade: 'M98 121L83.2 128L67.5 121L80 105Z',
  },
  {
    muscle: 'biceps',
    d: 'M62 109L46 123L41 135L43 151L50 158L57 150L63 129Z',
    light: 'M62 109L46 123L41 135L53 136Z',
    shade: 'M50 158L57 150L63 129L53 136Z',
  },
  {
    muscle: 'antebrazo',
    d: 'M42 161L57 158L58 174L51 200L45 211L36 209L34 182Z',
    light: 'M42 161L57 158L47 180L34 182Z',
    shade: 'M58 174L51 200L45 211L47 180Z',
  },
  { muscle: null, d: 'M36 214L46 215L48 229L41 241L34 232Z', light: '', shade: '' },
  { muscle: 'abdomen', d: 'M81.9 131L97.9 127L97.7 146L79.3 146Z', light: 'M81.9 131L97.9 127L79.3 146Z', shade: '' },
  { muscle: 'abdomen', d: 'M79 149L97.7 149L97.7 165L78.8 165Z', light: 'M79 149L97.7 149L78.8 165Z', shade: '' },
  { muscle: 'abdomen', d: 'M78.8 168L97.6 168L97.7 184L80.2 184Z', light: 'M78.8 168L97.6 168L80.2 184Z', shade: '' },
  { muscle: 'abdomen', d: 'M80.4 187L97.7 187L98 225L87.2 211Z', light: '', shade: 'M97.7 187L98 225L87.2 211Z' },
  {
    muscle: 'oblicuos',
    d: 'M65.5 127L77.4 133L75.7 186L84.1 214L67 203L67 178L63.7 152Z',
    light: 'M65.5 127L77.4 133L75.4 158L63.7 152Z',
    shade: 'M75.7 186L84.1 214L67 203L67 178Z',
  },
  {
    muscle: 'abductores',
    d: 'M64.1 206L77.9 215L73.9 232L63 262L59.9 238Z',
    light: 'M64.1 206L77.9 215L67.9 234L59.9 238Z',
    shade: 'M73.9 232L63 262L67.9 234Z',
  },
  {
    muscle: 'cuadriceps',
    d: 'M80.1 217L86.7 222L89 244L87 264L90 288L82 305L70 300L62 278L64 265L75.9 233Z',
    light: 'M75.9 233L80 262L74 292L62 278L64 265Z',
    shade: 'M89 244L87 264L90 288L82 305L80 262Z',
  },
  {
    muscle: 'aductores',
    d: 'M88.8 225L98 231L98 262L95 280L91 284L89 264L91 244Z',
    light: 'M88.8 225L98 231L95 250L91 244Z',
    shade: 'M98 262L95 280L91 284L95 250Z',
  },
  {
    muscle: null,
    d: 'M67 314L78 319L89 313L93 338L87 376L84 392L75 392L69 364L64 337Z',
    light: 'M67 314L78 319L77 356L64 337Z',
    shade: 'M89 313L93 338L87 376L77 356Z',
  },
  { muscle: null, d: 'M74 396L85 396L88 412L68 412Z', light: '', shade: '' },
];

export const FLAT_BACK: FlatSide = [
  { muscle: null, d: 'M100 8L88 14L84 30L89 46L96 54L100 54Z', light: '', shade: '' },
  {
    muscle: 'trapecio',
    d: 'M99 60L91 58L88 69L67 79L82 92L98.9 134Z',
    light: 'M88 69L67 79L82 92L99 84Z',
    shade: 'M82 92L98.9 134L99 102Z',
  },
  {
    muscle: 'deltoide_posterior',
    d: 'M64 80L49 83L40 95L38 112L45 121L60 107L67 93Z',
    light: 'M64 80L49 83L40 95L55 98Z',
    shade: 'M45 121L60 107L67 93L55 98Z',
  },
  {
    muscle: 'deltoide_lateral',
    d: 'M55 81.8L49 83L40 95L38 112L45 121L50 100Z',
    light: 'M54.3 81.94L49 83L40 95L50.68 97.14Z',
    shade: '',
  },
  {
    muscle: 'dorsal',
    d: 'M70 86L80 96L95.5 140L96.5 174L81.2 159L70.7 135L66 108Z',
    light: 'M70 86L80 96L82.5 124L66 108Z',
    shade: 'M95.5 140L96.5 174L81.2 159L82.5 124Z',
  },
  {
    muscle: 'espalda_media',
    d: 'M70 86L80 96L87.8 118L67.7 118L66 108Z',
    light: 'M70 86L80 96L81.96 118L76.31 118L66 108Z',
    shade: '',
  },
  {
    muscle: 'triceps',
    d: 'M62 109L46 123L41 135L43 151L50 158L57 150L63 129Z',
    light: 'M62 109L46 123L41 135L53 136Z',
    shade: 'M50 158L57 150L63 129L53 136Z',
  },
  {
    muscle: 'antebrazo',
    d: 'M42 161L57 158L58 174L51 200L45 211L36 209L34 182Z',
    light: 'M42 161L57 158L47 180L34 182Z',
    shade: 'M58 174L51 200L45 211L47 180Z',
  },
  { muscle: null, d: 'M36 214L46 215L48 229L41 241L34 232Z', light: '', shade: '' },
  {
    muscle: 'lumbar',
    d: 'M71.9 154L97.6 180L97.8 207L73.4 201L75.2 177Z',
    light: 'M71.9 154L97.6 180L75.2 177Z',
    shade: 'M97.6 180L97.8 207L75.2 177Z',
  },
  {
    muscle: 'abductores',
    d: 'M71.6 205L90.3 210L78.5 223L66 238L62.1 222Z',
    light: 'M71.6 205L90.3 210L72.9 218L62.1 222Z',
    shade: 'M78.5 223L66 238L72.9 218Z',
  },
  {
    muscle: 'gluteo',
    d: 'M92.5 211L97.9 213L98 243L84 251L67 242L67 240L80.7 225Z',
    light: 'M92.5 211L97.9 213L87.9 232L80.7 225Z',
    shade: 'M98 243L84 251L67 242L87.9 232Z',
  },
  {
    muscle: 'isquios',
    d: 'M66 247L84 256L97 249L95 285L88 304L72 301L63 275Z',
    light: 'M66 247L84 256L78 282L63 275Z',
    shade: 'M97 249L95 285L88 304L78 282Z',
  },
  {
    muscle: 'pantorrilla',
    d: 'M67 314L78 319L89 313L93 338L87 376L84 392L75 392L69 364L64 337Z',
    light: 'M67 314L78 319L77 356L64 337Z',
    shade: 'M89 313L93 338L87 376L77 356Z',
  },
  { muscle: null, d: 'M74 396L85 396L88 412L68 412Z', light: '', shade: '' },
];

type Point = [number, number];
const points = (d: string): Point[] =>
  d
    .replace(/[MZ]/g, '')
    .split('L')
    .map((p) => p.trim().split(/\s+/).map(Number) as Point);

function inside(shape: Point[], x: number, y: number) {
  let within = false;
  shape.forEach(([x1, y1], i) => {
    const [x2, y2] = shape[(i + 1) % shape.length];
    if (y1 > y !== y2 > y && x < x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)) within = !within;
  });
  return within;
}

/** Hasta dónde se busca alrededor del dedo, por si cae justo entre dos músculos. */
const REACH = [0, 3, 6];
const AROUND = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);

/** Músculo que hay en un punto del dibujo. */
export function flatMuscleAt(side: FlatSide, x: number, y: number): Muscle | null {
  for (const reach of REACH)
    for (const angle of reach === 0 ? [0] : AROUND) {
      const [px, py] = [x + reach * Math.cos(angle), y + reach * Math.sin(angle)];
      const half = Math.min(px, 2 * FLAT_VIEW.axis - px);
      const hit = [...side].reverse().find((p) => p.muscle !== null && inside(points(p.d), half, py));
      if (hit) return hit.muscle;
    }
  return null;
}
