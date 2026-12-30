// Los dibujos de la pantalla bloqueada, la isla y los widgets de iPhone, como imágenes: allá no se puede dibujar un trazo.
// Se pintan una vez y quedan guardados con un nombre que depende de lo que son.
import { FLAT_VIEW } from '@/domain/body-2d';
import type { Figure } from '@/domain/figures-2d';
import { type Fit, pathNumbers } from '@/domain/svg-path';
import type { WidgetBody } from '@/domain/widget-card';
import { ICON_SHAPES } from '@/ui/icon-shapes';
import { LOGO_MONO } from '@/ui/logo-shapes';

import type { Art, Layer } from '../../../modules/widget-art';
import { LIT, OFF, SOFT } from '../body-tones';
import type { Tones } from '../rank-colors';

/** Sobre qué va: la tarjeta oscura o clara, la roja, y la isla, que siempre es negra. */
export type Ground = 'dark' | 'light' | 'red' | 'island';

const INK: Record<Ground, string> = { dark: '#f2f2f2', light: '#0f0f0f', red: '#ffffff', island: '#ffffff' };
const ACCENT: Record<Ground, string> = { dark: '#b32424', light: '#b32424', red: '#ffffff', island: '#e0413c' };

type BodyTones = { on: Tones; off: Tones; dim: Tones };
const onRed: Tones = { base: '#ffffff', light: '#ffffff', shade: '#d7b2b2' };
const bright: Tones = { base: '#e0413c', light: '#e45a55', shade: '#9d2e2a' };
export const BODY: Record<Ground, BodyTones> = {
  dark: { on: LIT, off: OFF.dark, dim: SOFT.dark },
  light: { on: LIT, off: OFF.light, dim: SOFT.light },
  red: { on: onRed, off: { base: '#a34444', light: '#af5c5c', shade: '#9b3636' }, dim: onRed },
  island: { on: bright, off: { base: '#4a4a4a', light: '#616161', shade: '#343434' }, dim: bright },
};

/** Lo que se ve de medio cuerpo, en unidades del dibujo. */
const HALF = 172;
const HAIR = '#ffffff2b';
const HAIR_LIGHT = '#ffffff24';

/** Un nombre que solo se repite si el dibujo es el mismo. */
function nameOf(text: string): string {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}.png`;
}

const artOf = (width: number, height: number, layers: Layer[]): Art => ({
  name: nameOf(JSON.stringify([width, height, layers])),
  width,
  height,
  layers,
});

/** Los lados del cuerpo uno junto al otro, `width` cada uno. `whole`: hasta los pies. */
export function bodyArt(
  figure: Figure,
  body: WidgetBody,
  ground: Ground,
  {
    width,
    gap = 4,
    sides,
    whole = false,
  }: { width: number; gap?: number; sides: ('front' | 'back')[]; whole?: boolean },
): Art {
  const tones = BODY[ground];
  const scale = width / FLAT_VIEW.width;
  const y = whole ? FLAT_VIEW.y : body.top;
  const layers: Layer[] = [];
  const put = (d: string, fill: string, fit: Fit) => {
    if (d) layers.push({ d: pathNumbers(d, fit), fill });
  };
  sides.forEach((side, i) => {
    const left = i * (width + gap) - FLAT_VIEW.x * scale;
    const straight: Fit = { sx: scale, sy: scale, dx: left, dy: -y * scale };
    // Solo está dibujada una mitad: la otra es la misma al revés.
    const mirrored: Fit = { ...straight, sx: -scale, dx: left + 2 * FLAT_VIEW.axis * scale };
    const pieces = figure[side];
    for (const fit of [straight, mirrored])
      for (const p of pieces) {
        if (p.hair === 'whole') continue;
        const { base, light, shade } =
          p.muscle && body.lit.includes(p.muscle)
            ? tones.on
            : p.muscle && body.dim.includes(p.muscle)
              ? tones.dim
              : tones.off;
        put(p.d, base, fit);
        if (p.hair) put(p.d, HAIR, fit);
        put(p.light, p.hair ? HAIR_LIGHT : light, fit);
        if (!p.hair) put(p.shade, shade, fit);
      }
    for (const p of pieces.filter((x) => x.hair === 'whole')) {
      put(p.d, tones.off.base, straight);
      put(p.d, HAIR, straight);
      put(p.light, HAIR_LIGHT, straight);
    }
  });
  const height = (whole ? FLAT_VIEW.height : HALF) * scale;
  return artOf(width * sides.length + gap * (sides.length - 1), Math.round(height * 10) / 10, layers);
}

type Shape = readonly ['rect' | 'path' | 'circle', Readonly<Record<string, string | number>>];

/** Los que solo están en el tablero de iPhone. */
const OWN = {
  dumbbell: [
    ['path', { fill: 'currentColor', stroke: 'none', d: 'M8.5 10.5h7v3h-7zM.5 10.7h2v2.6h-2zM21.5 10.7h2v2.6h-2z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M5.7 5l2.8 1.2v11.6L5.7 19zM18.3 5l-2.8 1.2v11.6l2.8 1.2z' }],
    [
      'path',
      { fill: 'currentColor', stroke: 'none', d: 'M2.5 7.6l2.2-.8v10.4l-2.2-.8zM21.5 7.6l-2.2-.8v10.4l2.2-.8z' },
    ],
  ],
  moon: [
    [
      'path',
      {
        fill: 'currentColor',
        stroke: 'none',
        d: 'M14.5 2L8 3.5L3.5 8L2.5 13.5L4.8 18.5L9.5 21.7L15 21.7L19.5 19L22 14.5L17 15.8L13 13.5L11.3 9L12 5Z',
      },
    ],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M4.8 18.5L13 13.5L17 15.8L22 14.5L19.5 19L15 21.7L9.5 21.7Z' }],
  ],
} as const satisfies Record<string, readonly Shape[]>;

const SHAPES = {
  ...OWN,
  gym: ICON_SHAPES.gym,
  running: ICON_SHAPES.running,
  ciclismo: ICON_SHAPES.cycling,
  caminata: ICON_SHAPES.walking,
  skip: ICON_SHAPES.skip,
};
export type ArtIcon = keyof typeof SHAPES;

function pathOf([tag, p]: Shape): string {
  const n = (key: string) => Number(p[key] ?? 0);
  if (tag === 'circle') {
    const r = n('r');
    return `M${n('cx') - r} ${n('cy')}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  }
  if (tag === 'rect') {
    const [w, h, r] = [n('width'), n('height'), n('rx')];
    const corner = (x: number, y: number) => (r ? `a${r} ${r} 0 0 1 ${x} ${y}` : '');
    return (
      `M${n('x') + r} ${n('y')}h${w - 2 * r}${corner(r, r)}v${h - 2 * r}${corner(-r, r)}` +
      `h${2 * r - w}${corner(-r, -r)}v${2 * r - h}${corner(r, -r)}z`
    );
  }
  return String(p.d);
}

const alpha = (n: number) =>
  Math.round(n * 255)
    .toString(16)
    .padStart(2, '0');

export function iconArt(name: ArtIcon, size: number, ground: Ground): Art {
  const scale = size / 24;
  const paint = (value: unknown, opacity: unknown) => {
    if (value === 'none') return undefined;
    const dark = value === '#7d1717' || value === '#6e1212';
    // Sobre rojo no se vería el rojo: va blanco, y lo más oscuro, más tenue.
    if (ground === 'red' && dark) return `${INK.red}99`;
    const color = value === '#b32424' ? ACCENT[ground] : value === 'currentColor' ? INK[ground] : String(value);
    return opacity === undefined ? color : color + alpha(Number(opacity));
  };
  const layers = (SHAPES[name] as readonly Shape[]).map((shape): Layer => {
    const p = shape[1];
    const fill = paint(p.fill ?? 'none', p.fillOpacity);
    const stroke = paint(p.stroke ?? 'currentColor', p.strokeOpacity);
    return {
      d: pathNumbers(pathOf(shape), { sx: scale, sy: scale, dx: 0, dy: 0 }),
      ...(fill && { fill }),
      ...(stroke && { stroke, width: Number(p.strokeWidth ?? 1.5) * scale }),
    };
  });
  return artOf(size, size, layers);
}

/** La marca, junto al nombre de la app. */
export function markArt(size: number, color: string): Art {
  const scale = size / 100;
  return artOf(size, size, [{ d: pathNumbers(LOGO_MONO, { sx: scale, sy: scale, dx: 0, dy: 0 }), fill: color }]);
}

/** El recorrido de una salida (`outlineOf`), en un cuadro de ese tamaño. */
export function routeArt(spans: number[][], size: number, color: string): Art {
  const stroke = size > 90 ? 4 : 3;
  const max = (odd: number) => Math.max(1, ...spans.flatMap((s) => s.filter((_, i) => i % 2 === odd)));
  const scale = Math.min((size - stroke) / max(0), (size - stroke) / max(1));
  const fit: Fit = {
    sx: scale,
    sy: scale,
    dx: (size - max(0) * scale) / 2,
    dy: (size - max(1) * scale) / 2,
  };
  const layers = spans.map((s): Layer => {
    const points = Array.from({ length: s.length / 2 }, (_, i) => `${s[i * 2]} ${s[i * 2 + 1]}`);
    return { d: pathNumbers(`M${points.join('L')}`, fit), stroke: color, width: stroke, round: true };
  });
  return artOf(size, size, layers);
}

const BAR = { height: 7, gap: 3 };
const BAR_COLORS = {
  dark: { on: '#b32424', off: '#303030' },
  light: { on: '#b32424', off: '#e0e0e0' },
  red: { on: '#ffffff', off: '#5a0e0e' },
};

/** Una barra en pedazos, uno por ejercicio y tan largo como sus series. */
export function partsArt(parts: [done: number, total: number][], width: number, ground: keyof typeof BAR_COLORS): Art {
  const { height: h, gap } = BAR;
  const { on, off } = BAR_COLORS[ground];
  const total = parts.reduce((n, p) => n + p[1], 0) || 1;
  const unit = (width - gap * (parts.length - 1)) / total;
  const straight: Fit = { sx: 1, sy: 1, dx: 0, dy: 0 };
  const layers: Layer[] = [];
  let x = 0;
  for (const [done, of] of parts) {
    const w = of * unit;
    const r = Math.min(h, w) / 2;
    const left = `M${x + r} 0`;
    const back = `H${x + r}A${r} ${h / 2} 0 0 1 ${x + r} 0Z`;
    const whole = `${left}H${x + w - r}A${r} ${h / 2} 0 0 1 ${x + w - r} ${h}${back}`;
    layers.push({ d: pathNumbers(whole, straight), fill: done >= of ? on : off });
    const until = x + Math.max((w * done) / of, r);
    if (done > 0 && done < of) layers.push({ d: pathNumbers(`${left}H${until}V${h}${back}`, straight), fill: on });
    x += w + gap;
  }
  return artOf(width, h, layers);
}
