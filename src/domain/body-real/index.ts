// El cuerpo con músculos de anatomía real. Los datos los arma `scripts/build-real-body.mjs` a partir de BodyParts3D
// (© The Database Center for Life Science, licencia CC BY 4.0) y traen solo media figura: la otra mitad se refleja.
import { isMuscle } from '../anatomy';
import type { BodyPart } from '../body-3d';
import data from './data.json';

function bytesOf(text: string): Uint8Array {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

/** Lee una parte y le agrega su reflejo; los puntos del centro son los mismos para los dos lados. */
export function readPart({ muscle, points, faces, data: text }: (typeof data.parts)[number]): BodyPart {
  const view = new DataView(bytesOf(text).buffer);
  const [triangles, shades, corners]: [number[], number[], number[]] = [[], [], []];
  const other: number[] = [];
  for (let i = 0; i < points; i++) {
    for (let j = 0; j < 3; j++) triangles.push(view.getInt16((i * 3 + j) * 2, true) / 10000);
    shades.push(view.getUint8(points * 6 + i) / 255);
  }
  for (let i = 0; i < points; i++) {
    const [x, y, z] = triangles.slice(i * 3, i * 3 + 3);
    if (x === 0) other.push(i);
    else {
      other.push(shades.length);
      triangles.push(-x, y, z);
      shades.push(shades[i]);
    }
  }
  for (let t = 0; t < faces; t++) {
    const [a, b, c] = [0, 1, 2].map((j) => view.getUint16(points * 7 + (t * 3 + j) * 2, true));
    corners.push(a, b, c, other[a], other[c], other[b]);
  }
  return { muscle: isMuscle(muscle) ? muscle : null, base: muscle === 'fondo', triangles, shades, corners };
}

let parts: BodyPart[] | undefined;

export function realBodyParts(): BodyPart[] {
  parts ??= data.parts.map(readPart);
  return parts;
}
