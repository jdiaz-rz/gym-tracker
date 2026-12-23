// Recorridos con GPS: distancia y calidad de la señal a partir de los puntos. Funciones puras, sin base de datos.

export type TrackPoint = {
  /** Momento en que el GPS tomó el punto, en milisegundos. */
  at: number;
  lat: number;
  lon: number;
  /** Radio de error en metros; null si el celular no lo dice. */
  accuracy: number | null;
};

/** Un punto con más error que esto (metros) no se usa para medir. */
const MAX_ACCURACY = 25;
/** Menos que esto (metros) puede ser el GPS temblando con la persona quieta. */
const MIN_MOVE = 4;
const MAX_MOVE_NEEDED = 10;
/** Más rápido que esto (m/s, 126 km/h) es un salto del GPS, no alguien corriendo o en bici. */
const MAX_SPEED = 35;
const EARTH_RADIUS = 6_371_000;

/** Metros en línea recta entre dos puntos. */
export function metersBetween(a: Pick<TrackPoint, 'lat' | 'lon'>, b: Pick<TrackPoint, 'lat' | 'lon'>): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Metros recorridos, sin contar puntos imprecisos, saltos ni el temblor de estar quieto. `points` va por hora. */
export function trackMeters(points: TrackPoint[]): number {
  let total = 0;
  let last: TrackPoint | null = null;
  for (const p of points) {
    if (p.accuracy === null || p.accuracy > MAX_ACCURACY) continue;
    if (!last) {
      last = p;
      continue;
    }
    const moved = metersBetween(last, p);
    const seconds = (p.at - last.at) / 1000;
    if (seconds <= 0 || moved / seconds > MAX_SPEED) continue;
    if (moved < Math.max(MIN_MOVE, Math.min(p.accuracy, MAX_MOVE_NEEDED))) continue;
    total += moved;
    last = p;
  }
  return total;
}

/** El rato más largo sin puntos (segundos), contando desde que empezó y hasta que terminó. */
export function longestGapSec(points: Pick<TrackPoint, 'at'>[], from: number, to: number): number {
  const times = [from, ...points.map((p) => p.at), to];
  return Math.max(0, ...times.slice(1).map((t, i) => t - times[i])) / 1000;
}

/** Error típico (la mitad de los puntos es mejor que esto), o null si ningún punto lo dice. */
export function medianAccuracy(points: Pick<TrackPoint, 'accuracy'>[]): number | null {
  const known = points.flatMap((p) => (p.accuracy === null ? [] : [p.accuracy])).sort((a, b) => a - b);
  return known.length ? known[Math.floor(known.length / 2)] : null;
}
