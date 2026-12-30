// Las piezas con las que se arma un widget de iPhone. Allá se dibuja sin la app, así que cada tamaño viaja ya armado, como
// una lista de piezas, y `widget-layout.tsx` solo las pone.

/** Los colores de cada fondo están en `widget-layout.tsx`. */
export type Tone =
  | 'text'
  | 'soft'
  | 'wait'
  | 'dim'
  | 'go'
  | 'onGo'
  | 'button'
  | 'raised'
  | 'line'
  /** El borde de los botones cuando todo va de un solo color, y el de un día vacío. */
  | 'edge'
  | 'rim'
  | 'on'
  | 'off'
  | 'clear';

/** Sobre qué va un widget: `mono` es cuando el iPhone los pone todos de un solo color. */
export type CardGround = 'dark' | 'light' | 'red' | 'mono';
/** Un dibujo con el nombre que tiene sobre cada fondo, y su tamaño. */
export type Pic = { names: Partial<Record<CardGround, string>>; w: number; h: number };

type Sides = { top?: number; bottom?: number; leading?: number; trailing?: number };
type Place = 'leading' | 'center' | 'trailing' | 'top' | 'topLeading' | 'bottomLeading';

/** Lo que se le puede poner a cualquiera. */
export type Dress = {
  /** Aire por dentro y por fuera. */
  inset?: Sides;
  pad?: Sides;
  w?: number;
  h?: number;
  /** Usa todo el ancho o todo el alto. */
  wide?: boolean;
  tall?: boolean;
  at?: Place;
  fill?: Tone;
  round?: number;
  ring?: { tone: Tone; width: number };
  fade?: number;
  /** Lo último en encogerse. */
  first?: boolean;
};

export type Node = Dress &
  (
    | { is: 'row' | 'col'; gap: number; line?: string; kids: Node[] }
    | { is: 'text'; say: string; font: 'title' | 'strong' | 'text'; size: number; tone: Tone; lines: number }
    | { is: 'clock'; from: number; to: number; down: boolean; size: number; tone: Tone }
    /** La barra que se llena sola hasta que el reloj llega a cero. */
    | { is: 'timebar'; from: number; to: number; thick: number }
    | { is: 'symbol'; name: 'checkmark' | 'play.fill' | 'pause.fill'; size: number; tone: Tone }
    | { is: 'pic'; pic: Pic; stretch?: boolean }
    | { is: 'box' }
    | { is: 'space'; min: number }
    | { is: 'link'; url: string; kids: Node[] }
  );

/** Lo que dice un tamaño. `back`: el dibujo que asoma detrás. */
export type Face = { url: string; red: boolean; back?: { pic: Pic; at: 'topTrailing' | 'bottomTrailing' }; body: Node };
export type Family = 'systemSmall' | 'systemMedium' | 'systemLarge';
export type Faces = Partial<Record<Family, Face>>;
/** Un widget completo escrito: con un solo `null` adentro, el iPhone no guarda nada y sale en blanco. */
export type WidgetProps = { said: string };
export type Said = { folder: string; faces: Faces };

type Kid = Node | null | undefined | false | '';
const kidsOf = (kids: Kid[]) => kids.filter((k): k is Node => !!k);

export const row = (gap: number, kids: Kid[], dress: Dress & { line?: string } = {}): Node => ({
  is: 'row',
  gap,
  kids: kidsOf(kids),
  ...dress,
});
export const col = (gap: number, kids: Kid[], dress: Dress & { line?: string } = {}): Node => ({
  is: 'col',
  gap,
  kids: kidsOf(kids),
  ...dress,
});

type Say = Dress & { tone?: Tone; lines?: number };
const words =
  (font: 'title' | 'strong' | 'text', base: Tone) =>
  (say: string, size: number, { tone = base, lines = 1, ...dress }: Say = {}): Node | null =>
    say ? { is: 'text', say, font, size, tone, lines, ...dress } : null;
export const title = words('title', 'text');
export const strong = words('strong', 'text');
export const soft = words('text', 'soft');

export const space = (min = 0): Node => ({ is: 'space', min });
export const link = (url: string, kid: Node, dress: Dress = {}): Node => ({ is: 'link', url, kids: [kid], ...dress });

/** `width`: el alto sale solo. */
export const pic = (p: Pic | null, width?: number, dress: Dress = {}): Node | null =>
  p && { is: 'pic', pic: p, w: width ?? p.w, h: Math.round(((width ?? p.w) / p.w) * p.h * 10) / 10, ...dress };
/** Una barra: se estira a lo ancho. */
export const stretch = (p: Pic, thick = 7, dress: Dress = {}): Node => ({
  is: 'pic',
  pic: p,
  stretch: true,
  h: thick,
  ...dress,
});

export const divider = (dress: Dress = {}): Node => ({ is: 'box', h: 1, wide: true, fill: 'line', ...dress });
const symbol = (name: 'checkmark' | 'play.fill' | 'pause.fill', size: number, tone: Tone): Node => ({
  is: 'symbol',
  name,
  size,
  tone,
});

const round = (size: number, kid: Node): Node =>
  row(0, [kid], { w: size, h: size, at: 'center', fill: 'go', round: size / 2 });
export const check = (size: number) => round(size, symbol('checkmark', Math.round(size * 0.46), 'onGo'));
/** El chulo sin círculo, para lo que ya va sobre rojo. */
export const tick = (size: number) => symbol('checkmark', size, 'text');
export const play = (url: string, size: number) => link(url, round(size, symbol('play.fill', size * 0.37, 'onGo')));
export const pause = (size: number) => symbol('pause.fill', size, 'wait');
export const dot = (): Node => ({ is: 'box', w: 9, h: 9, fill: 'text', round: 4.5 });

type Pill = { label: string; url: string; go?: boolean; record?: boolean };
/** Un botón. `wide`: comparten el ancho por igual. */
export const pill = ({ label, url, go, record }: Pill, h: number, wide = true): Node =>
  link(
    url,
    row(
      8,
      [record && symbol('play.fill', 12, go ? 'onGo' : 'text'), strong(label, 15, { tone: go ? 'onGo' : 'text' })],
      {
        inset: { leading: wide ? 8 : 16, trailing: wide ? 8 : 16 },
        h,
        wide,
        at: 'center',
        fill: go ? 'go' : 'button',
        round: 18,
        ...(go && { ring: { tone: 'edge' as const, width: 2 } }),
      },
    ),
    { wide },
  );
/** En el pequeño se toca todo: solo se dice qué hace. */
export const hint = (label: string) => row(7, [symbol('play.fill', 11, 'text'), strong(label, 15)]);

/** «Mañana» y, debajo, lo que toca. */
export const under = (when: string, name: string, size = 15) => col(0, [soft(when, 13), strong(name, size)]);
/** «Mañana: Piernas», en gris y en negrita. */
export const inLine = (when: string, name: string, size = 14) =>
  row(4, [soft(when, size, { first: true }), strong(name, size)]);
/** Una cosa a cada lado. */
export const pair = (when: string, name: string, size = 15) =>
  row(12, [soft(when, 14, { first: true }), space(), strong(name, size)]);

/** Números con lo que son. `even`: repartidos en todo el ancho. */
export function figures(
  list: { n: string; unit: string }[],
  size: number,
  { gap = 20, even = false } = {},
): Node | null {
  if (!list.length) return null;
  const all = list.map((f) => col(2, [title(f.n, size), soft(f.unit, 13)]));
  return row(even ? 0 : gap, even ? all.flatMap((f, i) => (i ? [space(8), f] : [f])) : all, { line: 'top' });
}

/** Las series de un ejercicio, una marca por cada una; `now`, la que sigue. */
export const sets = (done: number, total: number, now: boolean, w = 11, h = 6): Node =>
  row(
    4,
    Array.from({ length: total }, (_, i): Node => {
      const next = now && i === done;
      const base = { is: 'box' as const, w, h, round: 2 };
      return next
        ? { ...base, fill: 'clear', ring: { tone: 'text', width: 1.5 } }
        : { ...base, fill: i < done ? 'on' : 'off' };
    }),
    { first: true },
  );

/** Todo lo de un tamaño, con su aire alrededor. */
export const whole = (gap: number, kids: Kid[]): Node => col(gap, kids, { wide: true, tall: true, at: 'topLeading' });
