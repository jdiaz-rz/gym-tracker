// Un trazo de SVG en números, para dibujarlo donde no se entiende el SVG (los widgets de iPhone). Funciones puras.

/** Cada orden y, después, sus puntos en coordenadas de verdad. */
export const MOVE = 0;
export const LINE = 1;
export const CURVE = 2;
export const CLOSE = 3;

/** Escala y corre: x → x * sx + dx. */
export type Fit = { sx: number; sy: number; dx: number; dy: number };
const SAME: Fit = { sx: 1, sy: 1, dx: 0, dy: 0 };

const COUNTS: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Órdenes con sus números. En los arcos, las dos banderas pueden ir pegadas a lo que sigue. */
function* ordersOf(d: string): Generator<[string, number[]]> {
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const count = COUNTS[letter.toLowerCase()];
    if (count === undefined) throw new Error(`Orden desconocida: ${letter}`);
    if (!count) {
      yield [letter, []];
      continue;
    }
    const numbers: number[] = [];
    let left = rest;
    for (;;) {
      left = left.replace(/^[\s,]+/, '');
      if (!left) break;
      const at = numbers.length % 7;
      const flag = count === 7 && (at === 3 || at === 4);
      const found = (flag ? /^[01]/ : /^[+-]?(\d+\.?\d*|\.\d+)/).exec(left);
      if (!found) throw new Error(`Trazo raro: ${left}`);
      numbers.push(Number(found[0]));
      left = left.slice(found[0].length);
    }
    for (let i = 0; i < numbers.length; i += count) {
      // Después del primer par, un «mover» sigue con líneas.
      const again = i && letter === 'm' ? 'l' : i && letter === 'M' ? 'L' : letter;
      yield [again, numbers.slice(i, i + count)];
    }
  }
}

export function pathNumbers(d: string, fit: Fit = SAME): number[] {
  const out: number[] = [];
  let [x, y, startX, startY] = [0, 0, 0, 0];
  // El punto de control anterior, para las curvas que siguen suaves.
  let control: [number, number] | null = null;
  const put = (order: number, ...points: number[]) => {
    out.push(order);
    for (let i = 0; i < points.length; i += 2)
      out.push(round(points[i] * fit.sx + fit.dx), round(points[i + 1] * fit.sy + fit.dy));
    if (points.length) [x, y] = points.slice(-2);
  };
  for (const [letter, n] of ordersOf(d)) {
    const kind = letter.toLowerCase();
    const relative = letter === kind;
    const px = (i: number) => n[i] + (relative ? x : 0);
    const py = (i: number) => n[i] + (relative ? y : 0);
    const mirror = (): [number, number] => (control ? [2 * x - control[0], 2 * y - control[1]] : [x, y]);
    let next: [number, number] | null = null;
    if (kind === 'm') {
      put(MOVE, px(0), py(1));
      [startX, startY] = [x, y];
    } else if (kind === 'l') put(LINE, px(0), py(1));
    else if (kind === 'h') put(LINE, px(0), y);
    else if (kind === 'v') put(LINE, x, py(0));
    else if (kind === 'c') {
      next = [px(2), py(3)];
      put(CURVE, px(0), py(1), ...next, px(4), py(5));
    } else if (kind === 's') {
      next = [px(0), py(1)];
      put(CURVE, ...mirror(), ...next, px(2), py(3));
    } else if (kind === 'q' || kind === 't') {
      const [cx, cy] = kind === 'q' ? [px(0), py(1)] : mirror();
      const [ex, ey] = kind === 'q' ? [px(2), py(3)] : [px(0), py(1)];
      next = [cx, cy];
      put(
        CURVE,
        x + ((cx - x) * 2) / 3,
        y + ((cy - y) * 2) / 3,
        ex + ((cx - ex) * 2) / 3,
        ey + ((cy - ey) * 2) / 3,
        ex,
        ey,
      );
    } else if (kind === 'a') {
      for (const curve of arc([x, y], n, [px(5), py(6)])) put(curve.length > 2 ? CURVE : LINE, ...curve);
    } else {
      out.push(CLOSE);
      [x, y] = [startX, startY];
    }
    control = next;
  }
  return out;
}

/** Un arco como curvas de hasta un cuarto de vuelta (la receta del apéndice de SVG). */
function arc([x1, y1]: number[], [rx0, ry0, turn, large, sweep]: number[], [x2, y2]: number[]): number[][] {
  let [rx, ry] = [Math.abs(rx0), Math.abs(ry0)];
  if (x1 === x2 && y1 === y2) return [];
  if (!rx || !ry) return [[x2, y2]];
  const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const [mx, my] = [(x1 - x2) / 2, (y1 - y2) / 2];
  const [ax, ay] = [cos * mx + sin * my, cos * my - sin * mx];
  const grow = Math.sqrt((ax / rx) ** 2 + (ay / ry) ** 2);
  if (grow > 1) [rx, ry] = [rx * grow, ry * grow];
  const under = (rx * ay) ** 2 + (ry * ax) ** 2;
  const side = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * ry) ** 2 / under - 1));
  const [bx, by] = [(side * rx * ay) / ry, (-side * ry * ax) / rx];
  const [cx, cy] = [cos * bx - sin * by + (x1 + x2) / 2, sin * bx + cos * by + (y1 + y2) / 2];
  const from = Math.atan2((ay - by) / ry, (ax - bx) / rx);
  let spread = Math.atan2((-ay - by) / ry, (-ax - bx) / rx) - from;
  if (sweep && spread < 0) spread += 2 * Math.PI;
  if (!sweep && spread > 0) spread -= 2 * Math.PI;
  const steps = Math.max(1, Math.ceil(Math.abs(spread) / (Math.PI / 2) - 1e-9));
  const step = spread / steps;
  const pull = (4 / 3) * Math.tan(step / 4);
  const at = (u: number, v: number) => [cx + rx * u * cos - ry * v * sin, cy + rx * u * sin + ry * v * cos];
  return Array.from({ length: steps }, (_, i) => {
    const [a, b] = [from + i * step, from + (i + 1) * step];
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    const end = i === steps - 1 ? [x2, y2] : at(cb, sb);
    return [...at(ca - pull * sa, sa + pull * ca), ...at(cb + pull * sb, sb - pull * cb), ...end];
  });
}
