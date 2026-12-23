// Arma `src/domain/body-real/data.json`, el cuerpo de anatomía real, a partir de BodyParts3D 4.0
// (© The Database Center for Life Science, licencia CC BY 4.0):
//   https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
// Uso: node scripts/build-real-body.mjs <carpeta con los .obj de isa_BP3D_4.0_obj_99.zip>
//
// La figura es simétrica: se trabaja solo la mitad de x < 0 y la app dibuja la otra. Medidas en milímetros:
// x a los lados, y hacia la espalda, z hacia arriba.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { clamp, compact, half, mix, normals, readObj, simplify, smooth, weld } from './mesh-tools.mjs';

const FOLDER = process.argv[2];
const OUT = join(import.meta.dirname, '../src/domain/body-real/data.json');

/** Archivos de cada músculo. No traen dorsal ni abdomen: esos salen de la forma del torso, más abajo. */
const PIECES = {
  pecho: ['FJ1446', 'FJ1464', 'FJ1447'],
  deltoide_anterior: ['FJ1468'],
  deltoide_lateral: ['FJ1467'],
  deltoide_posterior: ['FJ1513'],
  trapecio: ['FJ1554', 'FJ1520', 'FJ1521'],
  espalda_media: ['FJ1500', 'FJ1507', 'FJ1508', 'FJ1536', 'FJ1537'],
  biceps: ['FJ1486', 'FJ1512', 'FJ1478'],
  triceps: ['FJ1479', 'FJ1480', 'FJ1477'],
  antebrazo: [
    ...['FJ1472', 'FJ1475', 'FJ1487', 'FJ1489', 'FJ1490', 'FJ1491', 'FJ1492', 'FJ1496', 'FJ1499', 'FJ1502'],
    ...['FJ1517', 'FJ1474', 'FJ1516', 'FJ1473', 'FJ1518'],
  ],
  lumbar: ['FJ1527', 'FJ1528', 'FJ1535'],
  gluteo: ['FJ1418'],
  abductores: ['FJ1419', 'FJ1420', 'FJ1438'],
  aductores: ['FJ1401', 'FJ1402', 'FJ1403', 'FJ1404', 'FJ1421', 'FJ1427'],
  cuadriceps: ['FJ1433', 'FJ1441', 'FJ1442', 'FJ1443'],
  isquios: ['FJ1435', 'FJ1436', 'FJ1395', 'FJ1444'],
  pantorrilla: ['FJ1437', 'FJ1394', 'FJ1397'],
  oblicuos: ['FJ1452'],
  // Lo que se ve pero la app no cuenta aparte: sartorio, serrato, tibial, peroneos, rótula y cuello.
  resto: ['FJ3381', 'FJ1406', 'FJ1409', 'FJ1410', 'FJ1411', 'FJ1434', 'FJ1439', 'FJ1459', 'FJ1595'],
};
const SKIN = 'FJ2810';

// --- La piel, hundida hasta quedar justo debajo de los músculos: es el fondo entre ellos ---
function sunkSkin(skin, muscles) {
  const CELL = 12;
  const cells = new Map();
  const key = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
  for (const { v } of muscles)
    for (let i = 0; i < v.length; i += 3) {
      const k = key(v[i], v[i + 1], v[i + 2]);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(v[i], v[i + 1], v[i + 2]);
    }
  const { v, f } = skin;
  const n = normals(skin);
  const count = v.length / 3;
  let depth = new Float64Array(count);
  /** Hundimiento mínimo donde hay un músculo debajo, para que el fondo nunca lo tape. */
  const least = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]];
    const [nx, ny, nz] = [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]];
    let first = Infinity;
    for (let step = 0; step <= 36; step += CELL)
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++)
          for (let c = -1; c <= 1; c++) {
            const list = cells.get(key(x - nx * step + a * CELL, y - ny * step + b * CELL, z - nz * step + c * CELL));
            for (let j = 0; list && j < list.length; j += 3) {
              const [dx, dy, dz] = [x - list[j], y - list[j + 1], z - list[j + 2]];
              const along = dx * nx + dy * ny + dz * nz;
              if (along > -4 && along < first && dx * dx + dy * dy + dz * dz - along * along < 36) first = along;
            }
          }
    // Cabeza, manos y pies quedan con su forma.
    const keep = Math.max(smooth(1395, 1450, z), smooth(815, 765, z) * smooth(-205, -225, x), smooth(20, -10, z));
    depth[i] = (first === Infinity ? 8 : first + 7) * (1 - keep);
    if (first < Infinity) least[i] = (first + 5) * (1 - keep);
  }
  const near = Array.from({ length: count }, () => new Set());
  for (let i = 0; i < f.length; i += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      near[f[i + a]].add(f[i + b]);
      near[f[i + b]].add(f[i + a]);
    }
  for (let round = 0; round < 14; round++) {
    const next = new Float64Array(count);
    near.forEach((set, i) => {
      let s = depth[i];
      for (const j of set) s += depth[j];
      next[i] = s / (set.size + 1);
    });
    depth = next.map((d, i) => Math.max(d, least[i]));
  }
  const out = v.map((c, i) => c - n[i] * depth[Math.floor(i / 3)]);
  // La entrepierna queda lisa, como en un maniquí.
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [out[i * 3], out[i * 3 + 1], out[i * 3 + 2]];
    if (x < -48 || z < 640 || z > 850 || y > -90) continue;
    const front = mix(-112, -178, smooth(778, 850, z));
    out[i * 3 + 1] = Math.max(y, front);
    out[i * 3 + 2] = Math.max(z, 786);
  }
  // La costura del centro se queda en el centro.
  for (let i = 0; i < count; i++) if (v[i * 3] === 0) out[i * 3] = 0;
  return { v: out, f };
}

// --- Dorsal y abdomen: almohadillas sobre la forma real del torso ---
/** Distancia del eje del torso a la superficie, por ángulo (0 al frente, 180 atrás) y altura. */
function radialMap(mesh, pick, outward) {
  const AXIS = -95;
  const [z0, z1, dz, da] = [760, 1300, 3, 1.5];
  const [rows, cols] = [Math.round((z1 - z0) / dz) + 1, Math.round(180 / da) + 1];
  const map = new Float64Array(rows * cols).fill(NaN);
  const { v, f } = mesh;
  for (let i = 0; i < f.length; i += 3) {
    const p = [0, 1, 2].map((j) => {
      const k = f[i + j] * 3;
      const [x, y] = [v[k], v[k + 1] - AXIS];
      return { a: (Math.atan2(-x, -y) * 180) / Math.PI / da, r: Math.hypot(x, y), h: (v[k + 2] - z0) / dz };
    });
    if (p.some((q) => q.a < -2) || Math.max(...p.map((q) => q.a)) - Math.min(...p.map((q) => q.a)) > 40) continue;
    const [A, B, C] = p;
    const area = (B.a - A.a) * (C.h - A.h) - (C.a - A.a) * (B.h - A.h);
    if (Math.abs(area) < 1e-9) continue;
    // Las que miran hacia el eje son la capa de adentro o el lado de adentro del brazo.
    if (area > 0 !== outward) continue;
    for (let h = Math.max(0, Math.ceil(Math.min(A.h, B.h, C.h))); h <= Math.min(rows - 1, Math.max(A.h, B.h, C.h)); h++)
      for (
        let a = Math.max(0, Math.ceil(Math.min(A.a, B.a, C.a)));
        a <= Math.min(cols - 1, Math.max(A.a, B.a, C.a));
        a++
      ) {
        const w1 = ((B.a - a) * (C.h - h) - (C.a - a) * (B.h - h)) / area;
        const w2 = ((C.a - a) * (A.h - h) - (A.a - a) * (C.h - h)) / area;
        const w3 = 1 - w1 - w2;
        if (w1 < -1e-6 || w2 < -1e-6 || w3 < -1e-6) continue;
        const r = w1 * A.r + w2 * B.r + w3 * C.r;
        const at = h * cols + a;
        if (Number.isNaN(map[at]) || pick(r, map[at])) map[at] = r;
      }
  }
  return {
    AXIS,
    at(z, angle) {
      const [h, a] = [clamp((z - z0) / dz, 0, rows - 1.001), clamp(angle / da, 0, cols - 1.001)];
      const [i, j] = [Math.floor(h), Math.floor(a)];
      const [u, w] = [h - i, a - j];
      const g = (p, q) => map[p * cols + q];
      return (g(i, j) * (1 - w) + g(i, j + 1) * w) * (1 - u) + (g(i + 1, j) * (1 - w) + g(i + 1, j + 1) * w) * u;
    },
  };
}
function across(rows, z, k) {
  const i = clamp(rows.findIndex((r) => r[0] <= z) - 1, 0, rows.length - 2);
  const [a, b] = [rows[i], rows[i + 1]];
  return a[k] + (b[k] - a[k]) * smooth(0, 1, (a[0] - z) / (a[0] - b[0]));
}
/** `rows` = [altura, ángulo desde, ángulo hasta]; `depth(z, ángulo, u, v)` = cuánto queda por debajo de la piel. */
function pad(map, rows, depth, tall = 34, wide = 26) {
  const [v, f] = [[], []];
  const [top, bottom] = [rows[0][0], rows[rows.length - 1][0]];
  const ease = (k) => (1 - Math.cos(Math.PI * k)) / 2;
  for (let i = 0; i <= tall; i++)
    for (let j = 0; j <= wide; j++) {
      const z = top - (top - bottom) * (i / tall);
      const [from, to] = [across(rows, z, 1), across(rows, z, 2)];
      const u = ease(j / wide);
      const angle = from + (to - from) * u;
      const r = map.at(z, angle) - depth(z, angle, u, i / tall);
      const rad = (angle * Math.PI) / 180;
      v.push(-r * Math.sin(rad), map.AXIS - r * Math.cos(rad), z);
      if (i && j) {
        const [a, b, c, d] = [
          (i - 1) * (wide + 1) + j - 1,
          (i - 1) * (wide + 1) + j,
          i * (wide + 1) + j - 1,
          i * (wide + 1) + j,
        ];
        f.push(a, b, c, b, d, c);
      }
    }
  return { v, f };
}
const dome = (k, power) => 1 - Math.abs(2 * clamp(k, 0, 1) - 1) ** power;

// --- Qué se ve desde afuera, y cuánta luz le llega a cada punto ---
const DIRS = Array.from({ length: 90 }, (_, i) => {
  const z = 1 - (2 * i + 1) / 90;
  const [r, a] = [Math.sqrt(1 - z * z), i * 2.399963];
  return [r * Math.cos(a), r * Math.sin(a), z * 0.85];
}).map((d) => d.map((c) => c / Math.hypot(...d)));
const PIXEL = 2.2;
function lookFrom(dir, parts, onDepth) {
  const side = Math.abs(dir[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => a.map((c) => c / Math.hypot(...a));
  const right = unit(cross(side, dir));
  const up = cross(dir, right);
  const N = 1000;
  const depth = new Float32Array(N * N).fill(-1e9);
  const project = (x, y, z) => [
    (x * right[0] + (y + 95) * right[1] + (z - 780) * right[2]) / PIXEL + N / 2,
    (x * up[0] + (y + 95) * up[1] + (z - 780) * up[2]) / PIXEL + N / 2,
    x * dir[0] + (y + 95) * dir[1] + (z - 780) * dir[2],
  ];
  for (const { v, f } of parts)
    for (const flip of [1, -1])
      for (let i = 0; i < f.length; i += 3) {
        const [A, B, C] = [0, 1, 2].map((j) =>
          project(v[f[i + j] * 3] * flip, v[f[i + j] * 3 + 1], v[f[i + j] * 3 + 2]),
        );
        const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
        if (Math.abs(area) > 1e-9)
          for (let y = Math.ceil(Math.min(A[1], B[1], C[1])); y <= Math.max(A[1], B[1], C[1]); y++)
            for (let x = Math.ceil(Math.min(A[0], B[0], C[0])); x <= Math.max(A[0], B[0], C[0]); x++) {
              const w1 = ((B[0] - x) * (C[1] - y) - (C[0] - x) * (B[1] - y)) / area;
              const w2 = ((C[0] - x) * (A[1] - y) - (A[0] - x) * (C[1] - y)) / area;
              if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
              const d = w1 * A[2] + w2 * B[2] + (1 - w1 - w2) * C[2];
              const at = y * N + x;
              if (d > depth[at]) depth[at] = d;
            }
      }
  onDepth(depth, project, N);
}
/** De 0 a 1: qué tanto cielo ve cada punto. Los surcos ven poco y quedan oscuros. */
function openness(parts) {
  const sums = parts.map((p) => ({
    n: normals(p),
    lit: new Float64Array(p.v.length / 3),
    all: new Float64Array(p.v.length / 3),
  }));
  for (const dir of DIRS)
    lookFrom(dir, parts, (depth, project, N) =>
      parts.forEach((p, k) => {
        const { n, lit, all } = sums[k];
        for (let i = 0; i < lit.length; i++) {
          const facing = n[i * 3] * dir[0] + n[i * 3 + 1] * dir[1] + n[i * 3 + 2] * dir[2];
          if (facing <= 0.05) continue;
          const [x, y, d] = project(
            p.v[i * 3] + n[i * 3] * 2,
            p.v[i * 3 + 1] + n[i * 3 + 1] * 2,
            p.v[i * 3 + 2] + n[i * 3 + 2] * 2,
          );
          all[i] += facing;
          if (depth[Math.round(y) * N + Math.round(x)] < d + 2.5) lit[i] += facing;
        }
      }),
    );
  return sums.map(({ lit, all }) => Array.from(lit, (l, i) => (all[i] ? l / all[i] : 0)));
}

/** Deja solo las caras que se ven desde algún lado. */
const onlyVisible = (parts) => {
  const seen = openness(parts);
  return parts.map((p, k) => {
    const keep = [];
    for (let i = 0; i < p.f.length; i += 3) {
      const face = p.f.slice(i, i + 3);
      if (face.some((j) => seen[k][j] > 0)) keep.push(...face);
    }
    return { ...p, ...compact({ v: p.v, f: keep }) };
  });
};

// --- Armado ---
const read = (id) => readObj(join(FOLDER, `${id}.obj`));
// La piel trae dos capas: la de adentro no se ve y se va.
const [skin] = onlyVisible([half(weld([read(SKIN)]))]);
console.log('piel', skin.f.length / 3, 'caras');
const parts = Object.entries(PIECES).map(([muscle, ids]) => ({ muscle, ...simplify(weld(ids.map(read)), 0.5) }));
const part = (m) => parts.find((p) => p.muscle === m);

/** Giro de una cara que mira hacia afuera en el mapa de ángulo y altura. */
const OUTWARD = false;
const torso = radialMap(skin, (r, old) => r < old, OUTWARD);
/** Hasta dónde llega el abdomen a cada altura, en grados desde el centro. */
const ABS = [
  [1172, 2.5, 22],
  [1120, 2.5, 30],
  [1080, 2, 32],
  [1000, 2, 33],
  [920, 2, 30],
  [850, 2, 21],
  [806, 2, 9],
];
// Los oblicuos vienen con la lámina que tapa el abdomen: esa parte se quita.
const oblique = part('oblicuos');
oblique.f = oblique.f.filter((_, i, f) => {
  const t = Math.floor(i / 3) * 3;
  const [x, y, z] = [0, 1, 2].map(
    (k) => (oblique.v[f[t] * 3 + k] + oblique.v[f[t + 1] * 3 + k] + oblique.v[f[t + 2] * 3 + k]) / 3,
  );
  const angle = (Math.atan2(-x, -(y - torso.AXIS)) * 180) / Math.PI;
  return angle > across(ABS, clamp(z, 806, 1172), 2) - 1;
});
const LINES = [1172, 1112, 1056, 1002, 950, 806];
const abs = pad(
  torso,
  ABS,
  (z, _, u) => {
    const i = clamp(LINES.findIndex((l) => l <= z) - 1, 0, LINES.length - 2);
    const v = (LINES[i] - z) / (LINES[i] - LINES[i + 1]);
    return 12 - 9 * dome(u, 3) * (0.35 + 0.65 * dome(v, i === 4 ? 8 : 4));
  },
  80,
  18,
);
const trap = radialMap(part('trapecio'), (r, old) => r > old, OUTWARD);
const LAT = [
  [1212, 112, 124],
  [1190, 104, 150],
  [1160, 96, 171],
  [1100, 94, 174],
  [1040, 106, 173],
  [980, 128, 171],
  [925, 152, 169],
];
const lat = pad(torso, LAT, (z, angle, u, v) => {
  // Más arriba la piel ya es la del brazo: ahí se sigue el ancho que traía el torso.
  const arm = Math.max(0, torso.at(z, angle) - torso.at(Math.min(z, 1120), angle) - 3);
  const under = torso.at(z, angle) - trap.at(z, angle) + 2;
  return arm + Math.max(11 - 7 * dome(u, 3) * dome(v, 5), Number.isNaN(under) ? 0 : under);
});
parts.push({ muscle: 'abdomen', ...abs }, { muscle: 'dorsal', ...lat });

const base = { muscle: 'fondo', ...sunkSkin(skin, parts) };
const all = [...parts, { ...base, ...simplify(base, 0.6, ['LockBorder']) }];
const count = (list) => list.reduce((s, p) => s + p.f.length / 3, 0);
console.log('caras al empezar', count(all));
const visible = onlyVisible(all);
console.log('caras que se ven', count(visible));
const done = visible.map((p) => ({
  ...p,
  ...simplify(p, p.muscle === 'fondo' ? 1.2 : 1, p.muscle === 'fondo' ? ['LockBorder'] : []),
}));
const light = openness(done);

// Medidas de la app: metros, y hacia arriba, z hacia el frente. Se guardan enteros de décimas de milímetro.
const SCALE = 1.06;
const encoded = done.map((p, k) => {
  const n = p.v.length / 3;
  const bytes = Buffer.alloc(n * 7 + p.f.length * 2);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [p.v[i * 3], p.v[i * 3 + 1], p.v[i * 3 + 2]];
    [x * SCALE, (z + 78) * SCALE, -(y + 95) * SCALE].forEach((c, j) =>
      bytes.writeInt16LE(Math.round(c * 10), (i * 3 + j) * 2),
    );
    bytes[n * 6 + i] = Math.round(smooth(0.1, 0.85, light[k][i]) * 255);
  }
  p.f.forEach((i, j) => bytes.writeUInt16LE(i, n * 7 + j * 2));
  console.log(p.muscle.padEnd(20), 'puntos', n, 'caras', p.f.length / 3);
  return { muscle: p.muscle, points: n, faces: p.f.length / 3, data: bytes.toString('base64') };
});
mkdirSync(join(OUT, '..'), { recursive: true });
const text = JSON.stringify({
  credit:
    'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. Modificado.',
  parts: encoded,
});
writeFileSync(OUT, `${text}\n`);
console.log('caras', count(done), 'peso', Math.round(text.length / 1024), 'KB');
