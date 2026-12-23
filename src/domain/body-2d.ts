// El cuerpo plano de Progreso, de frente y de espalda: los trazos del mapa muscular del diseño de Julián, partidos
// por músculo. Solo está la mitad que cae a la izquierda del dibujo; la otra es la misma al revés (eje en x = 100).
import type { Muscle } from './anatomy';

export type FlatPiece = { muscle: Muscle | null; d: string };
export type FlatSide = {
  /** Las de más abajo en la lista se dibujan encima: los abductores van sobre el muslo y el glúteo. */
  pieces: FlatPiece[];
  /** Caras con luz y con sombra, encima de los colores: dan el volumen. */
  light: string;
  shade: string;
};

/** Cuadro en el que cabe un lado del cuerpo. */
export const FLAT_VIEW = { x: 26, y: 4, width: 148, height: 412, axis: 100 } as const;

const HEAD: FlatPiece = { muscle: null, d: 'M100 8L88 14L84 30L89 46L96 54L100 54Z' };
const FOREARM: FlatPiece = { muscle: 'antebrazo', d: 'M42 161L57 158L58 174L51 200L45 211L36 209L34 182Z' };
const HAND: FlatPiece = { muscle: null, d: 'M36 214L46 215L48 229L41 241L34 232Z' };
const FOOT: FlatPiece = { muscle: null, d: 'M74 396L85 396L88 412L68 412Z' };
const SHIN = 'M67 314L78 319L89 313L93 338L87 376L84 392L75 392L69 364L64 337Z';
const UPPER_ARM = 'M62 109L46 123L41 135L43 151L50 158L57 150L63 129Z';
const OUTER_DELT: FlatPiece = { muscle: 'deltoide_lateral', d: 'M55 82L49 83L40 95L38 112L44 120L48 100Z' };
const INNER_DELT = 'M64 80L57 81.500L50 100L46 120L60 107L67 93Z';

export const FLAT_FRONT: FlatSide = {
  pieces: [
    HEAD,
    { muscle: 'trapecio', d: 'M99 60L91 58L88 69L66 79L99 83Z' },
    OUTER_DELT,
    { muscle: 'deltoide_anterior', d: INNER_DELT },
    { muscle: 'pecho', d: 'M70 83L98 87L98 121L84 128L68 121L61 108L68 96Z' },
    { muscle: 'biceps', d: UPPER_ARM },
    FOREARM,
    HAND,
    { muscle: 'abdomen', d: 'M83 131L98 127L98 146L82 146Z' },
    { muscle: 'abdomen', d: 'M82 149L98 149L98 165L82 165Z' },
    { muscle: 'abdomen', d: 'M82 168L98 168L98 184L83 184Z' },
    { muscle: 'abdomen', d: 'M83 187L98 187L98 225L88 211Z' },
    { muscle: 'oblicuos', d: 'M67 127L79 133L79 186L85 214L70 203L72 178L69 152Z' },
    { muscle: 'cuadriceps', d: 'M68 207L90 225L94 250L90 290L82 305L70 300L62 278L60 238Z' },
    { muscle: 'abductores', d: 'M68 207L71 231L61.200 262L60 238Z' },
    { muscle: 'aductores', d: 'M93 229L98 232L98 258L95 276L97 250Z' },
    { muscle: null, d: SHIN },
    FOOT,
  ],
  light:
    'M88 69L66 79L99 83ZM64 80L49 83L40 95L55 98ZM70 83L98 87L80 105L68 96ZM62 109L46 123L41 135L53 136ZM42 161L57 158L47 180L34 182ZM83 131L98 127L82 146ZM82 149L98 149L82 165ZM82 168L98 168L83 184ZM67 127L79 133L79 158L69 152ZM68 207L81 246L75 290L62 278L60 238ZM67 314L78 319L77 356L64 337Z',
  shade:
    'M45 121L60 107L67 93L55 98ZM98 121L84 128L68 121L80 105ZM50 158L57 150L63 129L53 136ZM58 174L51 200L45 211L47 180ZM98 187L98 225L88 211ZM79 186L85 214L70 203L72 178ZM90 225L94 250L90 290L82 305L81 246ZM89 313L93 338L87 376L77 356Z',
};

export const FLAT_BACK: FlatSide = {
  pieces: [
    HEAD,
    { muscle: 'trapecio', d: 'M99 60L91 58L88 69L67 79L82 92L99 134Z' },
    OUTER_DELT,
    { muscle: 'deltoide_posterior', d: INNER_DELT },
    { muscle: 'espalda_media', d: 'M70 86L80 96L88 117L68 115L66 108Z' },
    { muscle: 'dorsal', d: 'M68.500 117.500L89 119.500L96 140L97 174L84 159L73 135Z' },
    { muscle: 'triceps', d: UPPER_ARM },
    FOREARM,
    HAND,
    { muscle: 'lumbar', d: 'M76 154L98 180L98 207L76 201L79 177Z' },
    { muscle: 'gluteo', d: 'M74 206L98 213L98 243L84 251L67 242L64 222Z' },
    { muscle: 'abductores', d: 'M74 206L84 208.900L65.500 232L64 222Z' },
    { muscle: 'isquios', d: 'M66 247L84 256L97 249L95 285L88 304L72 301L63 275Z' },
    { muscle: 'pantorrilla', d: SHIN },
    FOOT,
  ],
  light:
    'M88 69L67 79L82 92L99 84ZM70 86L80 96L83 116L68 115L66 108ZM76 154L98 180L79 177ZM64 80L49 83L40 95L55 98ZM62 109L46 123L41 135L53 136ZM42 161L57 158L47 180L34 182ZM74 206L98 213L82 229L64 222ZM66 247L84 256L78 282L63 275ZM67 314L78 319L77 356L64 337Z',
  shade:
    'M82 92L99 134L99 102ZM96 140L97 174L84 159L83 124ZM98 180L98 207L79 177ZM45 121L60 107L67 93L55 98ZM50 158L57 150L63 129L53 136ZM58 174L51 200L45 211L47 180ZM98 243L84 251L67 242L82 229ZM97 249L95 285L88 304L78 282ZM89 313L93 338L87 376L77 356Z',
};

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
      const hit = [...side.pieces].reverse().find((p) => p.muscle !== null && inside(points(p.d), half, py));
      if (hit) return hit.muscle;
    }
  return null;
}
