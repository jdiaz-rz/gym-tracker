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
const MAX_ACCURACY = 40;
/** Menos que esto (metros) puede ser el GPS temblando con la persona quieta. */
const MIN_MOVE = 5;
/**
 * Cuánto puede cambiar la velocidad de un momento a otro (m/s por raíz de segundo). Más bajo quita más temblor, pero
 * recorta las curvas; con este valor, caminar, correr e ir en bici quedan a ±5 % en recorridos simulados.
 */
const AGILITY = 0.5;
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

/**
 * Metros recorridos. Primero quita los puntos imprecisos y los saltos, y luego suaviza el camino: sumar los puntos tal
 * cual cuenta también el zigzag del error (una caminata de 1 km daba 1,12). `points` va por hora.
 */
export function trackMeters(points: TrackPoint[]): number {
  const good: Measured[] = [];
  let last: TrackPoint | null = null;
  for (const p of points) {
    if (p.accuracy === null || p.accuracy > MAX_ACCURACY) continue;
    if (last) {
      const seconds = (p.at - last.at) / 1000;
      if (seconds <= 0 || metersBetween(last, p) / seconds > MAX_SPEED) continue;
    }
    good.push({ ...p, accuracy: p.accuracy });
    last = p;
  }
  if (good.length < 2) return 0;
  // En metros desde el primer punto: a esta escala la Tierra es plana.
  const rad = Math.PI / 180;
  const east = EARTH_RADIUS * rad * Math.cos(good[0].lat * rad);
  const x = smooth(good, (p) => (p.lon - good[0].lon) * east);
  const y = smooth(good, (p) => (p.lat - good[0].lat) * EARTH_RADIUS * rad);
  let total = 0;
  let from = 0;
  for (let i = 1; i < good.length; i++) {
    const moved = Math.hypot(x[i] - x[from], y[i] - y[from]);
    if (moved < MIN_MOVE) continue;
    total += moved;
    from = i;
  }
  return total;
}

type Measured = TrackPoint & { accuracy: number };

/**
 * Dónde estaba de verdad en cada momento, en un eje: filtro de Kalman con velocidad y repaso hacia atrás
 * (Rauch–Tung–Striebel). Cada punto pesa según su error y se apoya en los de antes y los de después.
 */
function smooth(points: Measured[], of: (p: Measured) => number): number[] {
  // Posición, velocidad y sus dudas (posición, cruzada, velocidad); `before` es lo previsto antes de mirar el punto.
  type Step = { x: number; v: number; a: number; b: number; c: number };
  const seen: (Step & { before: Step; dt: number })[] = [];
  let now: Step = { x: of(points[0]), v: 0, a: points[0].accuracy ** 2, b: 0, c: 25 };
  points.forEach((p, i) => {
    const dt = i ? (p.at - points[i - 1].at) / 1000 : 0;
    const q = AGILITY ** 2;
    const before: Step = {
      x: now.x + now.v * dt,
      v: now.v,
      a: now.a + 2 * dt * now.b + dt * dt * now.c + (q * dt ** 3) / 3,
      b: now.b + dt * now.c + (q * dt * dt) / 2,
      c: now.c + q * dt,
    };
    const doubt = before.a + Math.max(1, p.accuracy) ** 2;
    const [kx, kv] = [before.a / doubt, before.b / doubt];
    const miss = of(p) - before.x;
    now = {
      x: before.x + kx * miss,
      v: before.v + kv * miss,
      a: (1 - kx) * before.a,
      b: (1 - kx) * before.b,
      c: before.c - kv * before.b,
    };
    seen.push({ ...now, before, dt });
  });
  const out = seen.map((s) => s.x);
  let { x, v } = now;
  for (let i = seen.length - 2; i >= 0; i--) {
    const { before, dt } = seen[i + 1];
    const s = seen[i];
    const [ab, bb] = [s.a + dt * s.b, s.b + dt * s.c];
    const det = before.a * before.c - before.b ** 2;
    const dx = x - before.x;
    const dv = v - before.v;
    x = s.x + ((ab * before.c - s.b * before.b) * dx + (s.b * before.a - ab * before.b) * dv) / det;
    v = s.v + ((bb * before.c - s.c * before.b) * dx + (s.c * before.a - bb * before.b) * dv) / det;
    out[i] = x;
  }
  return out;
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
