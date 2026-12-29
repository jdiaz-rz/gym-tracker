// El iPhone no deja escoger cuánto dura una vibración (siempre es de unos 0,4 s): una larga se cambia por varias seguidas.

/** Cada cuánto puede empezar otra sin que se junten. */
const EVERY_MS = 500;

/**
 * Pasa un patrón de Android (espera, vibra, espera, vibra…) al del iPhone, que solo dice cuánto falta para cada golpe
 * desde el anterior.
 */
export function iphonePattern(pattern: number[]): number[] {
  const waits: number[] = [];
  let at = 0;
  let last: number | null = null;
  pattern.forEach((ms, i) => {
    if (i % 2) {
      const times = Math.max(1, Math.round(ms / EVERY_MS));
      for (let n = 0; n < times; n++) {
        const start: number = last === null ? at : Math.max(at + n * EVERY_MS, last + EVERY_MS);
        waits.push(start - (last ?? 0));
        last = start;
      }
    }
    at += ms;
  });
  return waits;
}
