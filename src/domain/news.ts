// Qué versiones contar en «Qué hay de nuevo».

function isAfter(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = x.findIndex((n, at) => n !== (y[at] ?? 0));
  return i >= 0 && x[i] > (y[i] ?? 0);
}

/** Las que trae esta app, la más nueva primero. `seen`: la última que la persona ya leyó. */
export function newsSince(versions: string[], current: string, seen: string | null): string[] {
  return versions
    .filter((v) => !isAfter(v, current) && (seen === null || isAfter(v, seen)))
    .sort((a, b) => (isAfter(a, b) ? -1 : 1));
}
