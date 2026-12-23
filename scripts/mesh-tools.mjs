// Herramientas de mallas para `build-real-body.mjs`. Una malla es { v: [x, y, z, …], f: [tres puntos por cara, …] }.
import { readFileSync } from 'node:fs';

import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

await MeshoptSimplifier.ready;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};

export function readObj(file) {
  const [v, f] = [[], []];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p[0] === 'v') v.push(+p[1], +p[2], +p[3]);
    else if (p[0] === 'f')
      for (let i = 3; i < p.length; i++) f.push(parseInt(p[1]) - 1, parseInt(p[i - 1]) - 1, parseInt(p[i]) - 1);
  }
  return { v, f };
}

/** Junta mallas y une los puntos repetidos. */
export function weld(meshes) {
  const [v, f, seen] = [[], [], new Map()];
  for (const m of meshes) {
    const to = [];
    for (let i = 0; i < m.v.length; i += 3) {
      const key = `${Math.round(m.v[i] * 20)},${Math.round(m.v[i + 1] * 20)},${Math.round(m.v[i + 2] * 20)}`;
      if (!seen.has(key)) {
        seen.set(key, v.length / 3);
        v.push(m.v[i], m.v[i + 1], m.v[i + 2]);
      }
      to.push(seen.get(key));
    }
    for (let i = 0; i < m.f.length; i += 3) {
      const [a, b, c] = [to[m.f[i]], to[m.f[i + 1]], to[m.f[i + 2]]];
      if (a !== b && b !== c && a !== c) f.push(a, b, c);
    }
  }
  return { v, f };
}
/** Quita los puntos que ninguna cara usa. */
export const compact = ({ v, f }) => {
  const [to, out] = [new Map(), []];
  const g = f.map((i) => {
    if (!to.has(i)) {
      to.set(i, out.length / 3);
      out.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]);
    }
    return to.get(i);
  });
  return { v: out, f: g };
};
export function normals({ v, f }) {
  const n = new Float64Array(v.length);
  for (let i = 0; i < f.length; i += 3) {
    const [a, b, c] = [f[i] * 3, f[i + 1] * 3, f[i + 2] * 3];
    const [ux, uy, uz] = [v[b] - v[a], v[b + 1] - v[a + 1], v[b + 2] - v[a + 2]];
    const [wx, wy, wz] = [v[c] - v[a], v[c + 1] - v[a + 1], v[c + 2] - v[a + 2]];
    const p = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    for (const k of [a, b, c]) for (let j = 0; j < 3; j++) n[k + j] += p[j];
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    for (let j = 0; j < 3; j++) n[i + j] /= l;
  }
  return n;
}
/** La malla con menos caras, sin alejarse más de `error` milímetros de la original. */
export function simplify(mesh, error, flags = []) {
  const m = compact(mesh);
  const pos = new Float32Array(m.v);
  const scale = MeshoptSimplifier.getScale(pos, 3);
  const [f] = MeshoptSimplifier.simplify(new Uint32Array(m.f), pos, 3, 12, error / scale, flags);
  return compact({ v: m.v, f: [...f] });
}

/** La mitad de x <= 0, cortada en x = 0. */
export function half({ v, f }) {
  const out = [];
  const at = (i) => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]];
  for (let i = 0; i < f.length; i += 3) {
    const tri = [at(f[i]), at(f[i + 1]), at(f[i + 2])];
    const poly = [];
    tri.forEach((p, j) => {
      const q = tri[(j + 1) % 3];
      if (p[0] <= 0) poly.push(p);
      if (p[0] <= 0 !== q[0] <= 0) {
        const k = p[0] / (p[0] - q[0]);
        poly.push([0, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]);
      }
    });
    for (let j = 2; j < poly.length; j++) out.push(...poly[0], ...poly[j - 1], ...poly[j]);
  }
  return weld([{ v: out, f: out.slice(0, out.length / 3).map((_, i) => i) }]);
}
