// El orden del ejercicio en el entreno: no rinde igual de primero que después de otros que cansan lo mismo. Con qué día
// se compara el de hoy y qué cambia en el peso sugerido. Funciones puras.
import type { Suggestion } from './progression';
import type { Work } from './short-day';
import { addDays } from './week';

/** Cómo llega hoy frente al día con que se compara. */
export type OrderNote = 'igual' | 'mas_cansado' | 'mas_fresco';

/** Un día en que se hizo: cuántos ejercicios de lo mismo llevaba encima y con cuánto peso. */
export type PastDay = { date: string; tired: number; weightKg: number };

/** Un día parecido más viejo que esto ya no dice cuánto levanta ahora. */
const LOOK_BACK_DAYS = 56;

/** Uno cansa al otro si el músculo principal de alguno trabaja en los dos: press de banca y fondos, remo y jalón. */
function shares(a: Work, b: Work): boolean {
  const uses = (w: Work, m: Work['primary']) => w.primary === m || w.secondary.includes(m);
  return uses(a, b.primary) || uses(b, a.primary);
}

/** Cuántos de los que se hicieron antes que `id` cansan lo mismo. `order`: los del día, por orden. */
export function tiredBefore(order: string[], id: string, works: Map<string, Work>): number {
  const own = works.get(id);
  if (!own) return 0;
  const at = order.indexOf(id);
  const before = new Set(at < 0 ? order : order.slice(0, at));
  return [...before].filter((other) => {
    const w = works.get(other);
    return w !== undefined && shares(own, w);
  }).length;
}

/** De primero solo se parece a de primero; ya con otros encima, uno más o uno menos no cambia mucho. */
const alike = (a: number, b: number) => a === b || (Math.min(a, b) > 0 && Math.abs(a - b) <= 1);

/**
 * Con qué días se compara hoy: el último si fue en un momento parecido y, si no, el parecido más reciente. `past` va del
 * más nuevo al más viejo. Sin ninguno parecido queda el último, y `order` dice en qué se diferencia hoy.
 * `skipped`: el último, si se dejó de lado.
 */
export function comparableDays(
  past: PastDay[],
  tired: number,
  today: string,
  assisted = false,
): { days: PastDay[]; order: OrderNote; skipped: PastDay | null } {
  const last = past[0];
  if (!last) return { days: [], order: 'igual', skipped: null };
  const near = past.filter((p) => alike(p.tired, tired));
  if (alike(last.tired, tired)) return { days: near.slice(0, 2), order: 'igual', skipped: null };
  const fresher = tired < last.tired;
  // Más descansado no toca menos peso que el último día, ni más cansado toca más. En asistida, el peso es ayuda.
  const sense = (p: PastDay) => (p.weightKg - last.weightKg) * (fresher ? 1 : -1) * (assisted ? -1 : 1) >= 0;
  if (near[0] && near[0].date >= addDays(today, -LOOK_BACK_DAYS) && sense(near[0])) {
    return { days: near.slice(0, 2), order: 'igual', skipped: last };
  }
  return { days: past.slice(0, 2), order: fresher ? 'mas_fresco' : 'mas_cansado', skipped: null };
}

/** Más cansado que la vez anterior no se sube, y más descansado no se baja: antes se repite el peso. */
export function withOrder(s: Suggestion | null, order: OrderNote, lastKg: number | null): Suggestion | null {
  if (!s || order === 'igual' || lastKg === null) return s;
  const hold = (why: 'mas_cansado' | 'mas_fresco'): Suggestion => ({ kind: 'mantener', weightKg: lastKg, why });
  if (order === 'mas_cansado') {
    const firm = s.kind === 'mantener' && (s.why === 'maximo' || s.why === 'sin_ayuda');
    return firm || s.kind === 'descarga' ? s : hold('mas_cansado');
  }
  return s.kind === 'bajar' || (s.kind === 'mantener' && s.why === 'bajo_una_vez') ? hold('mas_fresco') : s;
}
