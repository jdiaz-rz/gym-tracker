// Cuentas de una lista que se arrastra: dónde va cada renglón según los altos medidos y el que se lleva en el dedo.
// Corren en el hilo de la pantalla, por eso llevan 'worklet'.

/** Dónde empieza el renglón `i`. */
export function topOf(i: number, heights: number[], gap: number): number {
  'worklet';
  let top = 0;
  for (let j = 0; j < i; j++) top += (heights[j] ?? 0) + gap;
  return top;
}

/** El puesto que le toca al renglón `from` si su borde de arriba va en `y`: cambia al pasar la mitad del vecino. */
export function targetOf(from: number, y: number, heights: number[], gap: number): number {
  'worklet';
  const bottom = y + (heights[from] ?? 0);
  let to = from;
  for (let j = from + 1; j < heights.length; j++) {
    if (bottom > topOf(j, heights, gap) + heights[j] / 2) to = j;
  }
  for (let j = from - 1; j >= 0; j--) {
    if (y < topOf(j, heights, gap) + heights[j] / 2) to = j;
  }
  return to;
}

/** Cuánto se corre el renglón `i` para abrirle espacio al que va de `from` a `to`. */
export function shiftOf(i: number, from: number, to: number, heights: number[], gap: number): number {
  'worklet';
  const size = (heights[from] ?? 0) + gap;
  if (i > from && i <= to) return -size;
  if (i < from && i >= to) return size;
  return 0;
}

/** Dónde queda el borde de arriba del que se suelta en `to`. */
export function landingOf(from: number, to: number, heights: number[], gap: number): number {
  'worklet';
  if (to <= from) return topOf(to, heights, gap);
  return topOf(to, heights, gap) + heights[to] - (heights[from] ?? 0);
}

/** Al intercambiar: el renglón de `targets` sobre el que va el centro del que se lleva, o su propio puesto si no hay. */
export function overOf(from: number, y: number, heights: number[], gap: number, targets: number[]): number {
  'worklet';
  const center = y + (heights[from] ?? 0) / 2;
  for (const j of targets) {
    const top = topOf(j, heights, gap);
    if (center >= top && center < top + (heights[j] ?? 0)) return j;
  }
  return from;
}

/** La lista con lo de `from` puesto en `to`. */
export function moveTo<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** A esta distancia del borde la pantalla empieza a deslizarse sola, hasta esta velocidad por cuadro. */
export const EDGE = 90;
const MAX_SPEED = 12;

/** Cuánto se desliza en un cuadro si el dedo entró `inside` en la franja del borde. */
export function edgeSpeed(inside: number): number {
  'worklet';
  return Math.min(MAX_SPEED, (inside / EDGE) * MAX_SPEED);
}
