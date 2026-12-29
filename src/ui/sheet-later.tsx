// Dejar para después el ejercicio de la hoja, y deshacerlo desde el que quedó en su lugar.
import type { DayProgress } from '@/db/session';
import { laterFor } from '@/domain/later';
import { nameToday, nextSetOf } from '@/domain/rest';
import { withPlan } from '@/domain/rest-notice';
import type { RoutineDay, ScheduledExercise } from '@/domain/routine';
import { type TodayItem, findScheduled } from '@/domain/today';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space } from '@/theme';
import { DoneCard } from '@/ui/done-card';
import type { useRestTimer } from '@/ui/rest-timer';
import type { useTodayNotice } from '@/ui/today-notice';

export type PutOffParams = {
  /** El que se acaba de dejar para después. */
  luego?: string;
  /** Los que se han dejado uno tras otro, separados por comas: también están ocupados. */
  ocupados?: string;
};

/** La lista de hoy como estaba antes de dejar el último, para deshacerlo. */
let before: TodayItem[] | undefined;

export function putOffFrom({
  day,
  progress,
  ex,
  sets,
  arrived,
  edits,
  goTo,
  rest,
  t,
}: {
  day: RoutineDay;
  progress: DayProgress;
  ex: ScheduledExercise;
  /** Las que ya tiene hoy. */
  sets: number;
  arrived: PutOffParams;
  edits: ReturnType<typeof useTodayNotice>;
  goTo: (id: string, params?: PutOffParams) => void;
  rest: ReturnType<typeof useRestTimer>;
  t: Dict;
}) {
  const { luego, ocupados } = arrived;
  // Con una serie hecha aquí ya pasó un rato: los de antes pueden estar libres.
  const busy = sets || !ocupados ? [] : ocupados.split(',');
  const later = laterFor(day.exercises, progress, ex.id, busy);
  const left = luego ? findScheduled(day, luego)?.ex : null;
  return {
    /** Con cuál se sigue; null si no se puede dejar. */
    next: later?.next ?? null,
    putOff: async () => {
      if (!later) return;
      before = await edits.putOff(later, progress);
      // Si está descansando, después ya no toca este.
      const next = nextSetOf(later.next, progress);
      if (rest.timer !== null && rest.remaining > 0) rest.redirect(withPlan(next, day.exercises, null, t));
      else rest.stop();
      goTo(next.id, { luego: ex.id, ocupados: [...busy, ex.id].join() });
    },
    left: left ? nameToday(left, progress) : null,
    undo: async () => {
      if (!left) return;
      if (before) await edits.restore(before);
      goTo(left.id);
    },
  };
}

export function PutOffCard({ later: { left, undo } }: { later: ReturnType<typeof putOffFrom> }) {
  const t = useT();
  if (!left) return null;
  return <DoneCard title={t.busy.moved(left)} note={t.busy.movedNote} onUndo={undo} style={{ marginTop: space.md }} />;
}
