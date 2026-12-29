// La imagen de una salida para compartir: lo que se puede elegir, cómo se guarda y los colores. Funciones puras.
export type ImageBack = 'mapa' | 'negro' | 'transparente';
export type ImageShape = 'historia' | 'cuadrada';
export type ImageStat = 'km' | 'speed' | 'time' | 'climb';
export type ImageLook = {
  back: ImageBack;
  /** Con el mapa de fondo, que sea el claro. */
  lightMap: boolean;
  shape: ImageShape;
  textColor: string;
  lineColor: string;
  /** Se ve el nivel de la persona. */
  level: boolean;
  stats: Record<ImageStat, boolean>;
};

/** Medidas del dibujo. La imagen sale tres veces más grande: 1080 × 1920 o 1080 × 1080. */
export const IMAGE_SIZES: Record<ImageShape, { width: number; height: number }> = {
  historia: { width: 360, height: 640 },
  cuadrada: { width: 360, height: 360 },
};
export const IMAGE_SCALE = 3;

/** Las letras de la imagen: la distancia en grande y, debajo, los demás datos en una fila. */
const TEXT: Record<
  ImageShape,
  { side: number; bottom: number; big: number; unit: number; label: number; value: number }
> = {
  historia: { side: 29, bottom: 49, big: 72, unit: 28, label: 16, value: 24 },
  cuadrada: { side: 22, bottom: 24, big: 46, unit: 20, label: 12, value: 18 },
};
/** Lo que ocupa una letra, en partes de su tamaño, y lo que se separan los datos. */
const CHAR = 0.6;
const MAX_GAP = 1.35;
const MIN_GAP = 0.6;

/** Tamaño y sitio de cada letra. Con datos largos se achican, para que no se monten ni se salgan. */
export function imageText(shape: ImageShape, big: string | null, values: string[]) {
  const { width, height } = IMAGE_SIZES[shape];
  const s = TEXT[shape];
  const room = width - 2 * s.side;
  const chars = values.reduce((n, v) => n + v.length * CHAR, 0);
  const gaps = Math.max(0, values.length - 1);
  const value = Math.min(s.value, room / Math.max(1, chars + gaps * MIN_GAP));
  const gap = gaps ? Math.min(MAX_GAP * value, (room - chars * value) / gaps) : 0;
  const starts = values.map(
    (_, i) => s.side + values.slice(0, i).reduce((x, v) => x + v.length * CHAR * value + gap, 0),
  );
  // Cada renglón se apoya en el de abajo.
  const valueY = height - s.bottom;
  const labelY = valueY - value * 1.12;
  const bigY = values.length ? labelY - s.label * 2 : valueY;
  const digits = big?.split(' ')[0].length ?? 0;
  const bigSize = Math.min(s.big, (room - s.unit * 1.8) / Math.max(1, digits * CHAR));
  const top = big ? bigY - bigSize * 0.75 : values.length ? labelY - s.label : height - s.bottom;
  return { side: s.side, starts, value, valueY, label: s.label, labelY, big: bigSize, unit: s.unit, bigY, top };
}

export const IMAGE_COLORS = [
  { id: 'white', hex: '#FFFFFF' },
  { id: 'gray', hex: '#A3A3A3' },
  { id: 'black', hex: '#111111' },
  { id: 'red', hex: '#E03131' },
  { id: 'orange', hex: '#F08C00' },
  { id: 'yellow', hex: '#FFD43B' },
  { id: 'green', hex: '#37B24D' },
  { id: 'blue', hex: '#339AF0' },
  { id: 'purple', hex: '#9775FA' },
  { id: 'pink', hex: '#F783AC' },
] as const;

export const FIRST_LOOK: ImageLook = {
  back: 'negro',
  lightMap: false,
  shape: 'historia',
  textColor: '#FFFFFF',
  lineColor: '#E03131',
  level: false,
  stats: { km: true, speed: true, time: true, climb: true },
};

const [WHITE, BLACK] = ['#FFFFFF', '#111111'];
export const onLightMap = (look: ImageLook): boolean => look.back === 'mapa' && look.lightMap;

/** Cambia el fondo. Si pasa de oscuro a claro o al revés, el blanco y el negro se cambian entre sí para que se lean. */
export function changeBack(look: ImageLook, change: Partial<Pick<ImageLook, 'back' | 'lightMap'>>): ImageLook {
  const next = { ...look, ...change };
  const light = onLightMap(next);
  if (light === onLightMap(look)) return next;
  const [from, to] = light ? [WHITE, BLACK] : [BLACK, WHITE];
  const turn = (hex: string) => (hex.toUpperCase() === from ? to : hex);
  return { ...next, textColor: turn(next.textColor), lineColor: turn(next.lineColor) };
}

export const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9A-F]{6}$/i.test(v);

/** Lo que la persona eligió la última vez. Lo que falte o no se entienda queda como viene de fábrica. */
export function readLook(text: string | null): ImageLook {
  let saved: Partial<ImageLook> = {};
  try {
    const value: unknown = JSON.parse(text ?? '{}');
    if (value && typeof value === 'object') saved = value;
  } catch {
    // Dañado: se empieza de nuevo.
  }
  const stat = (id: ImageStat) => saved.stats?.[id] !== false;
  return {
    back: saved.back === 'mapa' || saved.back === 'transparente' ? saved.back : 'negro',
    lightMap: saved.lightMap === true,
    shape: saved.shape === 'cuadrada' ? 'cuadrada' : 'historia',
    textColor: isColor(saved.textColor) ? saved.textColor : FIRST_LOOK.textColor,
    lineColor: isColor(saved.lineColor) ? saved.lineColor : FIRST_LOOK.lineColor,
    level: saved.level === true,
    stats: { km: stat('km'), speed: stat('speed'), time: stat('time'), climb: stat('climb') },
  };
}

/** El color con su tono (0 a 1, la vuelta del arcoíris) y lo claro que es (0 negro, 1 blanco). */
export function mixColor(tone: number, light: number): string {
  const strength = 0.85 * Math.min(light, 1 - light);
  const part = (n: number) => {
    const k = (n + tone * 12) % 12;
    const value = light - strength * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * value)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${part(0)}${part(8)}${part(4)}`.toUpperCase();
}

/** El tono y la claridad de un color, para poner las barras donde van. */
export function splitColor(hex: string): { tone: number; light: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const range = max - min;
  const light = (max + min) / 2;
  if (!range) return { tone: 0, light };
  const sixth = max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return { tone: sixth / 6, light };
}
