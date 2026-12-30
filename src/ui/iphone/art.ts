// Los dibujos de la pantalla bloqueada, la isla y los widgets de iPhone, como imágenes: allá no se puede dibujar un trazo.
// Se pintan una vez y quedan guardados con un nombre que depende de lo que son.
import type { Muscle } from '@/domain/anatomy';
import { FLAT_VIEW } from '@/domain/body-2d';
import { type Figure, halfOf } from '@/domain/figures-2d';
import { type Fit, pathNumbers } from '@/domain/svg-path';
import type { OutingSportId } from '@/domain/sports';
import type { WidgetBody } from '@/domain/widget-card';
import { ICON_SHAPES } from '@/ui/icon-shapes';
import { LOGO_MONO } from '@/ui/logo-shapes';

import type { Art, Layer } from '../../../modules/widget-art';
import { LIT, OFF, SOFT } from '../body-tones';
import type { Tones } from '../rank-colors';
import { TRACES } from './traces';

/** Sobre qué va: la tarjeta oscura o clara, la roja, la isla, que siempre es negra, y la que es de un solo color. */
export type Ground = 'dark' | 'light' | 'red' | 'island' | 'mono';

const INK: Record<Ground, string> = {
  dark: '#f2f2f2',
  light: '#0f0f0f',
  red: '#ffffff',
  island: '#ffffff',
  mono: '#ffffff',
};
const ACCENT: Record<Ground, string> = {
  dark: '#b32424',
  light: '#b32424',
  red: '#ffffff',
  island: '#e0413c',
  mono: '#ffffff',
};

type BodyTones = { on: Tones; off: Tones; dim: Tones };
const onRed: Tones = { base: '#ffffff', light: '#ffffff', shade: '#d7b2b2' };
const bright: Tones = { base: '#e0413c', light: '#e45a55', shade: '#9d2e2a' };
export const BODY: Record<Ground, BodyTones> = {
  dark: { on: LIT, off: OFF.dark, dim: SOFT.dark },
  light: { on: LIT, off: OFF.light, dim: SOFT.light },
  red: { on: onRed, off: { base: '#a34444', light: '#af5c5c', shade: '#9b3636' }, dim: onRed },
  island: { on: bright, off: { base: '#4a4a4a', light: '#616161', shade: '#343434' }, dim: bright },
  // De un solo color, lo que no trabaja se ve más transparente.
  mono: {
    on: { base: '#ffffff', light: '#ffffff', shade: '#ffffff' },
    off: { base: '#ffffff33', light: '#ffffff1f', shade: '#ffffff00' },
    dim: { base: '#ffffff80', light: '#ffffff1f', shade: '#ffffff00' },
  },
};

/** Lo que se ve de medio cuerpo, en unidades del dibujo. */
const HALF = 172;
/** Más abajo de aquí ya no se ve la cabeza. */
const HEAD = 100;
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

/** Medio cuerpo de piernas: los brazos cuelgan hasta ahí y quedarían las manos cortadas. */
const ARMS: Muscle[] = ['biceps', 'triceps', 'antebrazo'];
const HANDS = { above: 245, outside: 55 };
function isArm({ d, muscle }: Figure['front'][number]): boolean {
  if (muscle) return ARMS.includes(muscle);
  const [, x, y] = pathNumbers(d);
  return y < HANDS.above && x < HANDS.outside;
}

/** Las piernas de cerca, desde la cadera hasta la rodilla: a qué distancia del borde y de arriba, y cuánto miden. */
const CLOSE = { x: 56, down: 22, width: 88, height: 110 };

/** Un solo lado, el que más se enciende. De pierna se ve de cerca, si no hay nada encendido más abajo. */
export function bustArt(figure: Figure, body: WidgetBody, ground: Ground, width: number): Art {
  const lit = new Set([...body.lit, ...body.dim]);
  const { back, legs } = halfOf(figure, lit);
  const close = legs && !lit.has('pantorrilla');
  return bodyArt(figure, body, ground, { width, sides: [back ? 'back' : 'front'], close });
}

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
    close = false,
  }: { width: number; gap?: number; sides: ('front' | 'back')[]; whole?: boolean; close?: boolean },
): Art {
  const tones = BODY[ground];
  const scale = width / (close ? CLOSE.width : FLAT_VIEW.width);
  const y = whole ? FLAT_VIEW.y : close ? body.top + CLOSE.down : body.top;
  const legs = !whole && body.top > HEAD;
  const layers: Layer[] = [];
  const put = (d: string, fill: string, fit: Fit) => {
    if (d) layers.push({ d: pathNumbers(d, fit), fill });
  };
  sides.forEach((side, i) => {
    const left = i * (width + gap) - (close ? CLOSE.x : FLAT_VIEW.x) * scale;
    const straight: Fit = { sx: scale, sy: scale, dx: left, dy: -y * scale };
    // Solo está dibujada una mitad: la otra es la misma al revés.
    const mirrored: Fit = { ...straight, sx: -scale, dx: left + 2 * FLAT_VIEW.axis * scale };
    const pieces = legs ? figure[side].filter((p) => !isArm(p)) : figure[side];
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
  const height = (whole ? FLAT_VIEW.height : close ? CLOSE.height : HALF) * scale;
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
    if ((ground === 'red' || ground === 'mono') && dark) return `${INK[ground]}99`;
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

/** Una figura que ya viene en la app, en un cuadro de ese tamaño. */
export const imageArt = (image: string, size: number): Art => ({
  name: nameOf(`${image} ${size}`),
  width: size,
  height: size,
  layers: [{ d: [], image }],
});

/** La marca enorme que asoma abajo a la derecha: solo se pinta lo que se alcanza a ver. */
export function bigMarkArt(size: number, right: number, bottom: number, color: string): Art {
  const scale = size / 100;
  const layers = [{ d: pathNumbers(LOGO_MONO, { sx: scale, sy: scale, dx: 0, dy: 0 }), fill: color }];
  return artOf(size - right, size - bottom, layers);
}

/** El recorrido que va de fondo en los rojos, torcido y arriba a la derecha. `size`: 1 o, en el grande, 1.45. */
export function traceArt(sport: OutingSportId, size: number): Art {
  const [width, height] = [TRACE.width * size, TRACE.height * size];
  const [scale, angle] = [TRACE.scale * size, (38 * Math.PI) / 180];
  const { x, y } = { x: TRACE.x * size, y: TRACE.y * size };
  const d = pathNumbers(TRACES[sport]);
  // Se gira punto por punto, saltándose las órdenes.
  for (let i = 0; i < d.length;) {
    const points = POINTS[d[i++]];
    for (let p = 0; p < points; p++, i += 2) {
      const [a, b] = [d[i] * scale + TRACE.dx * size - x, d[i + 1] * scale + TRACE.dy * size - y];
      d[i] = Math.round((x + a * Math.cos(angle) - b * Math.sin(angle)) * 100) / 100;
      d[i + 1] = Math.round((y + a * Math.sin(angle) + b * Math.cos(angle)) * 100) / 100;
    }
  }
  const layer = { d, stroke: '#96201f', width: 7 * scale, round: true };
  return artOf(width, height, [layer]);
}
/** Cómo queda acomodado, igual que en Android, y cuántos puntos lleva cada orden de un trazo. */
const TRACE = { width: 240, height: 220, scale: 0.9077, dx: -6.3, dy: -57.6, x: 148, y: 74 };
const POINTS = [1, 1, 3, 0];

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
  light: { on: '#a31e1e', off: '#e0e0e0' },
  red: { on: '#ffffff', off: '#5a0e0e' },
  mono: { on: '#ffffff', off: '#ffffff33' },
};
/** Lo hecho, con la salida en pausa. */
const DULL = { dark: '#6a6a6a', light: '#8f8f8f', red: '#ffffff', mono: '#ffffff80' };

/** Una barra en pedazos, uno por ejercicio y tan largo como sus series. */
export function partsArt(
  parts: [done: number, total: number][],
  width: number,
  ground: keyof typeof BAR_COLORS,
  dull = false,
): Art {
  const { height: h, gap } = BAR;
  const { off } = BAR_COLORS[ground];
  const on = dull ? DULL[ground] : BAR_COLORS[ground].on;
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
