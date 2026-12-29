// Semana en curso: en qué fecha cae cada día de rutina y cómo se mueven. Funciones puras, sin base de datos.
// Las fechas son textos 'AAAA-MM-DD' en hora local.
import type { Dict } from '@/i18n/es';

import type { Routine, Weekday } from './routine';

/** Marca que la persona puso a un día esta semana. 'normal' = sin marca. */
export type Mark = 'normal' | 'saltado' | 'en_parte';

/** Día programado: un día de rutina con su fecha de esta semana. Sin fecha = no cupo en la semana. */
export type PlannedDay = { dayId: string; date: string | null; mark: Mark };

export type DayStatus = 'pendiente' | 'hecho' | 'en_parte' | 'saltado' | 'sin_hacer';

function parse(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function format(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(date: string, n: number): string {
  const d = parse(date);
  d.setDate(d.getDate() + n);
  return format(d);
}

export function weekdayOfDate(date: string): Weekday {
  const js = parse(date).getDay();
  return (js === 0 ? 7 : js) as Weekday;
}

/** Lunes de la semana de esa fecha. */
export function weekStartOf(date: string): string {
  const known = mondays.get(date);
  if (known) return known;
  const monday = addDays(date, 1 - weekdayOfDate(date));
  mondays.set(date, monday);
  return monday;
}
/** Con años de series se pregunta miles de veces por las mismas fechas. */
const mondays = new Map<string, string>();

/** Las 7 fechas de la semana, de lunes a domingo. */
export function weekDates(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

/** "el martes", "ayer", "mañana"… para hablar de una fecha de esta semana vista desde hoy. */
export function relativeDay(date: string, today: string, t: Dict): string {
  if (date === today) return t.common.today;
  if (date === addDays(today, -1)) return t.common.yesterday;
  if (date === addDays(today, 1)) return t.common.tomorrow;
  return t.common.onWeekday(t.common.weekdays[weekdayOfDate(date)]);
}

/** La semana tal como la dice la rutina, sin cambios. */
export function basePlan(routine: Routine, weekStart: string): PlannedDay[] {
  // En modo ciclo los días no tienen fecha fija.
  if (routine.mode === 'ciclo') return [];
  return routine.days
    .filter((d) => d.weekday !== null)
    .map((d) => ({ dayId: d.id, date: addDays(weekStart, d.weekday! - 1), mark: 'normal' as Mark }));
}

/**
 * La semana con los cambios guardados encima (los días que no tienen cambio quedan como en la rutina).
 * Se suman los días de fuera de la rutina puestos esta semana (días guardados) que estén en `known`.
 */
export function withStored(base: PlannedDay[], stored: PlannedDay[], known: string[] = []): PlannedDay[] {
  const extra = stored.filter((s) => known.includes(s.dayId) && !base.some((b) => b.dayId === s.dayId));
  return [...base.map((p) => stored.find((s) => s.dayId === p.dayId) ?? p), ...extra];
}

/**
 * Pone un día guardado en una fecha de esta semana: el día de rutina que tocaba ahí (si no está hecho)
 * queda saltado. Si ese día guardado ya estaba en otra fecha, se mueve.
 */
export function placeDay(plan: PlannedDay[], dayId: string, date: string, done: ReadonlySet<string>): PlannedDay[] {
  return [
    ...plan
      .filter((p) => p.dayId !== dayId)
      .map((p) =>
        p.date === date && p.mark === 'normal' && !done.has(p.dayId) ? { ...p, mark: 'saltado' as Mark } : p,
      ),
    { dayId, date, mark: 'normal' },
  ];
}

/** Quita un día guardado de esta semana; el día de rutina de esa fecha que quedó saltado vuelve. */
export function unplaceDay(plan: PlannedDay[], dayId: string): PlannedDay[] {
  const date = plan.find((p) => p.dayId === dayId)?.date ?? null;
  return plan
    .filter((p) => p.dayId !== dayId)
    .map((p) => (date !== null && p.date === date && p.mark === 'saltado' ? { ...p, mark: 'normal' as Mark } : p));
}

export function statusOf(p: PlannedDay, done: ReadonlySet<string>, today: string): DayStatus {
  if (done.has(p.dayId)) return 'hecho';
  if (p.mark === 'en_parte') return 'en_parte';
  if (p.mark === 'saltado') return 'saltado';
  if (p.date !== null && p.date < today) return 'sin_hacer';
  return 'pendiente';
}

/** Lo que se muestra del día: con series pero sin completarlas todas, «Hecho en parte». Para decidir se usa `statusOf`. */
export function shownStatus(
  p: PlannedDay,
  { done, partial, today }: { done: ReadonlySet<string>; partial: ReadonlySet<string>; today: string },
): DayStatus {
  const status = statusOf(p, done, today);
  return status === 'hecho' && partial.has(p.dayId) ? 'en_parte' : status;
}

/** Día que toca en esa fecha (sin contar saltados ni hechos en parte), o null si es libre. */
export function dayOn(plan: PlannedDay[], date: string): PlannedDay | null {
  return plan.find((p) => p.date === date && p.mark === 'normal') ?? null;
}

/** Días cuya fecha ya pasó sin series ni decisión, del más antiguo al más reciente. */
export function missedDays(plan: PlannedDay[], done: ReadonlySet<string>, today: string): PlannedDay[] {
  return plan.filter((p) => statusOf(p, done, today) === 'sin_hacer').sort((a, b) => (a.date! < b.date! ? -1 : 1));
}

export type MoveResult = { plan: PlannedDay[]; dropped: string | null };

/**
 * Pone un día en otra fecha y corre uno a uno los que estaban detrás hasta llegar a una fecha libre.
 * Si el último ya no cabe antes del lunes siguiente, queda saltado (y sin fecha).
 */
export function moveTo(plan: PlannedDay[], dayId: string, target: string, weekStart: string): MoveResult {
  const weekEnd = addDays(weekStart, 6);
  const next = plan.map((p) => ({ ...p }));
  const moving = next.find((p) => p.dayId === dayId)!;
  // Quién ocupa cada fecha antes de mover (el que se mueve deja libre la suya).
  const occupant = (date: string) =>
    plan.find((p) => p.date === date && p.mark === 'normal' && p.dayId !== dayId)?.dayId ?? null;

  let displaced = occupant(target);
  moving.date = target;
  moving.mark = 'normal';
  let date = target;
  let dropped: string | null = null;
  while (displaced) {
    const day = next.find((p) => p.dayId === displaced)!;
    date = addDays(date, 1);
    if (date > weekEnd) {
      day.date = null;
      day.mark = 'saltado';
      dropped = day.dayId;
      break;
    }
    displaced = occupant(date);
    day.date = date;
  }
  return { plan: next, dropped };
}

/** Hace hoy otro día: ese día pasa a hoy y el que tocaba hoy (si había) toma la fecha del otro. */
export function swapIntoToday(plan: PlannedDay[], dayId: string, today: string): PlannedDay[] {
  const chosen = plan.find((p) => p.dayId === dayId)!;
  const current = dayOn(plan, today);
  return plan.map((p) => {
    if (p.dayId === dayId) return { ...p, date: today, mark: 'normal' };
    if (current && p.dayId === current.dayId) return { ...p, date: chosen.date };
    return p;
  });
}

/**
 * Si un día se puede pasar a esa fecha (de hoy en adelante), cambiándolo con el que haya. `locked`: hoy ya tiene
 * series y no se toca. A una fecha ocupada solo va uno que también esté por hacer: si no, el otro quedaría en el pasado.
 */
export function canSwapTo(
  plan: PlannedDay[],
  dayId: string,
  date: string,
  { done, today, locked }: { done: ReadonlySet<string>; today: string; locked: boolean },
): boolean {
  const day = plan.find((p) => p.dayId === dayId);
  if (!day || done.has(dayId) || day.mark === 'en_parte') return false;
  if (date < today || date === day.date) return false;
  if (locked && (date === today || day.date === today)) return false;
  if (plan.some((p) => p.date === date && done.has(p.dayId))) return false;
  const there = plan.filter((p) => p.date === date && p.mark === 'normal');
  if (there.length === 0) return true;
  return there.length === 1 && day.mark === 'normal' && day.date !== null && day.date >= today;
}

/** Pasa un día a esa fecha; el que estaba ahí toma la suya. */
export function swapDates(plan: PlannedDay[], dayId: string, date: string): PlannedDay[] {
  const from = plan.find((p) => p.dayId === dayId)!.date;
  const there = dayOn(plan, date);
  return plan.map((p) => {
    if (p.dayId === dayId) return { ...p, date, mark: 'normal' };
    return p.dayId === there?.dayId ? { ...p, date: from } : p;
  });
}

export function setMark(plan: PlannedDay[], dayId: string, mark: Mark): PlannedDay[] {
  return plan.map((p) => (p.dayId === dayId ? { ...p, mark } : p));
}

/**
 * Días que se pueden hacer hoy en lugar del de hoy. Si hoy ya tiene día, solo los que vienen
 * (traer uno pasado lo dejaría sin hacer). Si hoy es libre, también los pasados sin hacer y los saltados.
 */
export function swapCandidates(plan: PlannedDay[], done: ReadonlySet<string>, today: string): PlannedDay[] {
  const hasToday = dayOn(plan, today) !== null;
  return plan.filter((p) => {
    const s = statusOf(p, done, today);
    if (s === 'pendiente') return p.date !== null && p.date > today;
    return !hasToday && (s === 'sin_hacer' || s === 'saltado');
  });
}

/** Días de los que se pueden sumar ejercicios a hoy: los que quedaron sin hacer o se saltaron. */
export function borrowCandidates(plan: PlannedDay[], done: ReadonlySet<string>, today: string): PlannedDay[] {
  return plan.filter((p) => {
    const s = statusOf(p, done, today);
    return s === 'sin_hacer' || s === 'saltado';
  });
}

/** Qué cambia de un plan a otro, para mostrarlo antes de confirmar. */
export function planChanges(
  before: PlannedDay[],
  after: PlannedDay[],
): { dayId: string; from: PlannedDay; to: PlannedDay }[] {
  return after
    .map((to) => ({ dayId: to.dayId, from: before.find((b) => b.dayId === to.dayId)!, to }))
    .filter(({ from, to }) => from.date !== to.date || from.mark !== to.mark);
}
