// La imagen de una salida para compartir: lo que se puede elegir, cómo se guarda y los colores. Funciones puras.
export type ImageBack = 'mapa' | 'negro' | 'transparente';
export type ImageShape = 'historia' | 'cuadrada';
export type ImageStat = 'km' | 'speed' | 'time';
export type ImageLook = {
  back: ImageBack;
  shape: ImageShape;
  textColor: string;
  lineColor: string;
  stats: Record<ImageStat, boolean>;
};

/** Medidas del dibujo. La imagen sale tres veces más grande: 1080 × 1920 o 1080 × 1080. */
export const IMAGE_SIZES: Record<ImageShape, { width: number; height: number }> = {
  historia: { width: 360, height: 640 },
  cuadrada: { width: 360, height: 360 },
};
export const IMAGE_SCALE = 3;

/** Ancho de una cifra de los datos, y lo más que se separa un dato del siguiente. */
const CHAR = 9.6;
const MAX_GAP = 36;

/** Dónde empieza cada dato en una fila de `room` de ancho: cada uno ocupa lo que mide, para que no se monten. */
export function statStarts(values: string[], room: number): number[] {
  const widths = values.map((v) => v.length * CHAR);
  const free = room - widths.reduce((a, b) => a + b, 0);
  const gap = Math.min(MAX_GAP, Math.max(0, free / Math.max(1, values.length - 1)));
  return widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b + gap, 0));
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
  shape: 'historia',
  textColor: '#FFFFFF',
  lineColor: '#E03131',
  stats: { km: true, speed: true, time: true },
};

const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9A-F]{6}$/i.test(v);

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
    shape: saved.shape === 'cuadrada' ? 'cuadrada' : 'historia',
    textColor: isColor(saved.textColor) ? saved.textColor : FIRST_LOOK.textColor,
    lineColor: isColor(saved.lineColor) ? saved.lineColor : FIRST_LOOK.lineColor,
    stats: { km: stat('km'), speed: stat('speed'), time: stat('time') },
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
