// Recorridos con GPS: distancia y calidad de la señal a partir de los puntos. Funciones puras, sin base de datos.

export type TrackPoint = {
  /** Momento en que el GPS tomó el punto, en milisegundos. */
  at: number;
  lat: number;
  lon: number;
  /** Radio de error en metros; null si el celular no lo dice. */
  accuracy: number | null;
};

/** Un punto bueno ya medido: dónde estaba de verdad y cuántos metros llevaba. */
export type TrackStep = { at: number; lat: number; lon: number; m: number };

type AltitudePoint = { at: number; altitude: number | null; altitudeError: number | null };

/** Un punto con más error que esto (metros) no se usa para medir. */
const MAX_ACCURACY = 40;
/** Menos que esto (metros) puede ser el GPS temblando con la persona quieta. */
const MIN_MOVE = 5;
/**
 * Cuánto puede cambiar la velocidad de un momento a otro (m/s por raíz de segundo). Más bajo quita más temblor, pero
 * recorta las curvas; con este valor, caminar, correr e ir en bici quedan a ±5 % en recorridos simulados.
 */
const AGILITY = 0.5;
/** Lo mismo para la altura, que cambia mucho más despacio que el camino. */
const CLIMB_AGILITY = 0.02;
/** Una altura con más error que esto (metros) no se usa, y la que no dice su error se toma con este otro. */
const MAX_ALTITUDE_ERROR = 20;
const USUAL_ALTITUDE_ERROR = 8;
/** Subir menos que esto (metros) puede ser el error de la altura. */
const MIN_CLIMB = 6;
/**
 * El error de la altura dura varios segundos, así que muchos puntos seguidos no lo corrigen y pesan menos. Con estos
 * valores, una hora en plano da unos 40 m de más y las lomas de 20 m quedan en cuatro quintos.
 */
const ALTITUDE_DOUBT = 3;
/** Más rápido que esto (m/s, 126 km/h) es un salto del GPS, no alguien corriendo o en bici. */
const MAX_SPEED = 35;
/**
 * Tantos puntos seguidos que coinciden entre sí no son saltos: si además son más que los de antes, los malos eran esos.
 * Pasa al empezar, cuando el celular entrega primero una ubicación vieja.
 */
const AGREEING = 5;
const EARTH_RADIUS = 6_371_000;

/** Metros en línea recta entre dos puntos. */
export function metersBetween(a: Pick<TrackPoint, 'lat' | 'lon'>, b: Pick<TrackPoint, 'lat' | 'lon'>): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Los puntos precisos y sin saltos. `points` va por hora. */
function goodPoints(points: TrackPoint[]): Measured[] {
  let good: Measured[] = [];
  /** Los últimos que parecen saltos, mientras coincidan entre sí. */
  let apart: Measured[] = [];
  const follows = (last: Measured | undefined, p: Measured) =>
    !last || metersBetween(last, p) / ((p.at - last.at) / 1000) <= MAX_SPEED;
  let at = -Infinity;
  for (const { accuracy, ...rest } of points) {
    if (accuracy === null || accuracy > MAX_ACCURACY || rest.at <= at) continue;
    const p = { ...rest, accuracy };
    at = p.at;
    if (follows(good.at(-1), p)) {
      good.push(p);
      apart = [];
      continue;
    }
    apart = follows(apart.at(-1), p) ? [...apart, p] : [p];
    if (apart.length >= AGREEING && apart.length > good.length) {
      good = apart;
      apart = [];
    }
  }
  return good;
}

/**
 * El recorrido punto por punto. Primero quita los puntos imprecisos y los saltos, y luego suaviza el camino: sumar los puntos tal
 * cual cuenta también el zigzag del error (una caminata de 1 km daba 1,12). `points` va por hora.
 */
export function measureTrack(points: TrackPoint[]): TrackStep[] {
  const good = goodPoints(points);
  if (good.length === 0) return [];
  // En metros desde el primer punto: a esta escala la Tierra es plana.
  const rad = Math.PI / 180;
  const east = EARTH_RADIUS * rad * Math.cos(good[0].lat * rad);
  const north = EARTH_RADIUS * rad;
  const error = (p: Measured) => p.accuracy;
  const x = smooth(good, (p) => (p.lon - good[0].lon) * east, error, AGILITY, 5);
  const y = smooth(good, (p) => (p.lat - good[0].lat) * north, error, AGILITY, 5);
  let m = 0;
  let from = 0;
  return good.map((p, i) => {
    const moved = Math.hypot(x[i] - x[from], y[i] - y[from]);
    if (moved >= MIN_MOVE) {
      m += moved;
      from = i;
    }
    return { at: p.at, lat: good[0].lat + y[i] / north, lon: good[0].lon + x[i] / east, m };
  });
}

/** Metros recorridos. */
export function trackMeters(points: TrackPoint[]): number {
  return measureTrack(points).at(-1)?.m ?? 0;
}

/** Metros de subida (lo que se baja no resta), o null si el celular no dio la altura. Es aproximado. */
export function climbMeters(points: AltitudePoint[]): number | null {
  const good: { at: number; altitude: number; error: number }[] = [];
  for (const p of points) {
    const error = p.altitudeError ?? USUAL_ALTITUDE_ERROR;
    if (p.altitude === null || error > MAX_ALTITUDE_ERROR || p.at <= (good.at(-1)?.at ?? -Infinity)) continue;
    good.push({ at: p.at, altitude: p.altitude, error });
  }
  if (good.length < 2) return null;
  let total = 0;
  let low = Infinity;
  for (const z of smooth(
    good,
    (p) => p.altitude,
    (p) => p.error * ALTITUDE_DOUBT,
    CLIMB_AGILITY,
    0.5,
  )) {
    if (z < low) low = z;
    else if (z - low >= MIN_CLIMB) {
      total += z - low;
      low = z;
    }
  }
  return total;
}

type Measured = TrackPoint & { accuracy: number };

/**
 * Dónde estaba de verdad en cada momento, en un eje: filtro de Kalman con velocidad y repaso hacia atrás
 * (Rauch–Tung–Striebel). Cada punto pesa según su error y se apoya en los de antes y los de después.
 * `agility`: cuánto puede cambiar la velocidad; `speed`: la velocidad que podría traer al empezar (m/s).
 */
function smooth<P extends { at: number }>(
  points: P[],
  of: (p: P) => number,
  error: (p: P) => number,
  agility: number,
  speed: number,
): number[] {
  // Posición, velocidad y sus dudas (posición, cruzada, velocidad); `before` es lo previsto antes de mirar el punto.
  type Step = { x: number; v: number; a: number; b: number; c: number };
  const seen: (Step & { before: Step; dt: number })[] = [];
  let now: Step = { x: of(points[0]), v: 0, a: error(points[0]) ** 2, b: 0, c: speed ** 2 };
  points.forEach((p, i) => {
    const dt = i ? (p.at - points[i - 1].at) / 1000 : 0;
    const q = agility ** 2;
    const before: Step = {
      x: now.x + now.v * dt,
      v: now.v,
      a: now.a + 2 * dt * now.b + dt * dt * now.c + (q * dt ** 3) / 3,
      b: now.b + dt * now.c + (q * dt * dt) / 2,
      c: now.c + q * dt,
    };
    const doubt = before.a + Math.max(1, error(p)) ** 2;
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
