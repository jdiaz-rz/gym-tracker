// Los dibujos de los fondos de la imagen: caras, discos, montañas, rayos y relieve. Funciones puras que dan trazos.
import type { GymBack } from './gym-image';

/** Dónde va el cuerpo: los dibujos salen de ahí para acompañarlo. */
export type Focus = { x: number; y: number; r: number };
export type SceneShape = { d: string; fill?: string; stroke?: string; width?: number; opacity: number };
export type SceneBack = Exclude<GymBack, 'transparente'>;

const n = (v: number) => String(Math.round(v * 10) / 10);
const path = (points: [number, number][]) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
/** Un azar que siempre da lo mismo: el dibujo no puede cambiar entre lo que se ve y lo que se guarda. */
const noise = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Caras como las del cuerpo, unas más claras que otras. */
function facets(width: number, height: number, ink: string, most: number): SceneShape[] {
  const cols = 4;
  const rows = Math.round((height / width) * cols);
  const at = (c: number, r: number): [number, number] => {
    const edge = (i: number, last: number, k: number) => (i === 0 || i === last ? 0 : (k - 0.5) * 0.7);
    return [
      ((c + edge(c, cols, noise(c, r))) * width) / cols,
      ((r + edge(r, rows, noise(c + 9, r + 4))) * height) / rows,
    ];
  };
  const out: SceneShape[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const [a, b, d, e] = [at(c, r), at(c + 1, r), at(c, r + 1), at(c + 1, r + 1)];
      const pair = (c + r) % 2 ? [[a, b, d] as const, [b, e, d] as const] : [[a, b, e] as const, [a, e, d] as const];
      pair.forEach((p, i) => out.push({ d: path([...p]), fill: ink, opacity: noise(c * 3 + i, r * 5 + 1) * most }));
    }
  return out;
}

const ring = ({ x, y }: Focus, r: number) =>
  `M${n(x - r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x + r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x - r)} ${n(y)}Z`;

/** Un disco de pesas detrás del cuerpo: el borde, los aros y el centro. */
function plate(f: Focus): SceneShape[] {
  const line = (k: number, width: number, opacity: number) => ({
    d: ring(f, f.r * k),
    stroke: '#FFFFFF',
    width: width * f.r,
    opacity,
  });
  return [
    line(1.5, 0.012, 0.07),
    line(1.26, 0.012, 0.1),
    { d: ring(f, f.r * 1.08), fill: '#FFFFFF', opacity: 0.045 },
    line(1, 0.13, 0.12),
    line(0.86, 0.012, 0.16),
    line(0.62, 0.012, 0.13),
    { d: ring(f, f.r * 0.42), fill: '#000000', opacity: 0.16 },
    line(0.42, 0.02, 0.14),
  ];
}

/** Tres filas de montañas, la de adelante más oscura. */
function mountains(width: number, f: Focus, height: number): SceneShape[] {
  const rows: { base: number; tall: number; peaks: number[]; fill: string }[] = [
    { base: 0.25, tall: 1.05, peaks: [0.55, 0.85, 0.45, 1, 0.4, 0.8, 0.6], fill: '#2A66A8' },
    { base: 0.5, tall: 0.75, peaks: [0.9, 0.4, 0.75, 0.3, 0.85, 0.45, 1], fill: '#1D5191' },
    { base: 0.95, tall: 0.6, peaks: [0.3, 0.75, 0.35, 0.6, 0.3, 0.9, 0.5], fill: '#143F75' },
  ];
  return rows.flatMap(({ base, tall, peaks, fill }, row) => {
    const step = width / (peaks.length - 1);
    const top = peaks.map((p, i): [number, number] => [
      i * step + (i % (peaks.length - 1) ? (noise(i, row) - 0.5) * step * 0.5 : 0),
      f.y + f.r * (base - p * tall),
    ]);
    const lit = top.flatMap(([x, y], i): SceneShape[] => {
      const next = top[i + 1];
      if (!next || y > next[1]) return [];
      // La cara que recibe la luz.
      return [
        {
          d: path([[x, y], next, [x + (next[0] - x) * 0.35, next[1] + f.r * 0.12]]),
          fill: '#FFFFFF',
          opacity: 0.14,
        },
      ];
    });
    return [{ d: path([[0, height], ...top, [width, height]]), fill, opacity: 1 }, ...lit];
  });
}

/** Rayos que salen de detrás del cuerpo. */
function rays(width: number, height: number, f: Focus): SceneShape[] {
  const count = 18;
  const far = Math.hypot(width, height);
  const to = (a: number): [number, number] => [f.x + Math.cos(a) * far, f.y + Math.sin(a) * far];
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + 0.06;
    const half = (Math.PI / count) * (0.35 + noise(i, 2) * 0.35);
    return { d: path([[f.x, f.y], to(a - half), to(a + half)]), fill: '#FFFFFF', opacity: 0.05 + noise(i, 7) * 0.05 };
  });
}

/** Las curvas de un mapa de montaña, alrededor del cuerpo. */
function relief(f: Focus): SceneShape[] {
  return Array.from({ length: 13 }, (_, i) => {
    const r = f.r * (0.3 + i * 0.17);
    const points = Array.from({ length: 48 }, (_, k): [number, number] => {
      const a = (k / 48) * Math.PI * 2;
      const wave = 1 + 0.13 * Math.sin(2 * a + 0.8 + i * 0.09) + 0.07 * Math.sin(3 * a + 2 - i * 0.12);
      return [f.x + Math.cos(a) * r * wave * 1.1, f.y + Math.sin(a) * r * wave];
    });
    return { d: path(points), stroke: '#FFFFFF', width: f.r * (i % 4 ? 0.008 : 0.016), opacity: i % 4 ? 0.12 : 0.2 };
  });
}

export function sceneShapes(back: SceneBack, width: number, height: number, focus: Focus): SceneShape[] {
  if (back === 'negro') return facets(width, height, '#FFFFFF', 0.07);
  if (back === 'rojo') return facets(width, height, '#000000', 0.2);
  if (back === 'claro') return facets(width, height, '#000000', 0.06);
  if (back === 'grafito') return plate(focus);
  if (back === 'azul') return mountains(width, focus, height);
  if (back === 'morado') return rays(width, height, focus);
  return relief(focus);
}
