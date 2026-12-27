// Lo que se cuenta al terminar el entreno de una fecha.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Equipment, isAssisted } from '@/domain/catalog';
import type { Muscle } from '@/domain/anatomy';
import { bodyOn, movesWholeBody } from '@/domain/profile';
import { rankSource } from '@/domain/rank-lifts';
import { type HistSet, ruleFor } from '@/domain/records';
import { type DayLift, type RankNews, rankNews, workTime } from '@/domain/summary';
import type { WeightUnit } from '@/domain/units';

import { attachDrops } from './drops';
import { exerciseName } from './factory-names';
import { listBodyWeights } from './profile';
import { getVariantSets } from './progress';
import { ranksAround } from './ranks';
import { listWarmups } from './warmup';

export type DaySummary = {
  /** En el orden en que se hicieron. */
  lifts: DayLift[];
  muscles: Muscle[];
  time: ReturnType<typeof workTime>;
  ranks: RankNews[];
};

type Row = {
  exercise_id: string;
  exercise_name: string;
  primary_muscle: Muscle;
  variant_id: string;
  variant_name: string;
  equipment: Equipment;
  unit: WeightUnit;
  dumbbell_pair: number;
  timed: number;
  deload: number;
  created_at: string;
} & Pick<HistSet, 'id' | 'weightKg' | 'reps'>;

export async function loadSummary(db: SQLiteDatabase, date: string): Promise<DaySummary> {
  const found = await db.getAllAsync<Row>(
    `SELECT st.id, st.exercise_id, e.name AS exercise_name, e.primary_muscle, st.variant_id, v.name AS variant_name, v.equipment,
            v.unit, v.dumbbell_pair, e.timed, se.deload, st.created_at, st.weight_kg AS weightKg, st.reps
     FROM exercise_set st JOIN session se ON se.id = st.session_id
       JOIN exercise e ON e.id = st.exercise_id JOIN variant v ON v.id = st.variant_id
     WHERE se.date = ? ORDER BY st.created_at`,
    date,
  );
  const rows = await attachDrops(db, found);
  const warmups = await listWarmups(db, date);
  const weights = await listBodyWeights(db);
  const byVariant = new Map<string, DayLift>();
  for (const r of rows) {
    let lift = byVariant.get(r.variant_id);
    if (!lift) {
      const variant = { id: r.variant_id, name: r.variant_name, equipment: r.equipment, timed: r.timed === 1 };
      // En la máquina asistida se mueve el cuerpo menos la ayuda.
      const whole = movesWholeBody(r.exercise_id, isAssisted(variant) ? 'peso_corporal' : r.equipment);
      lift = {
        exerciseId: r.exercise_id,
        exerciseName: exerciseName(r.exercise_id, r.exercise_name),
        variantId: r.variant_id,
        unit: r.unit,
        bodyKg: whole ? (bodyOn(weights, date) ?? 0) : 0,
        pair: r.dumbbell_pair === 1,
        rule: ruleFor(variant, r.exercise_id, weights),
        sets: [],
        before: (await getVariantSets(db, r.variant_id)).filter((s) => s.date < date),
      };
      byVariant.set(r.variant_id, lift);
    }
    lift.sets.push({ weightKg: r.weightKg, reps: r.reps, ...(r.drops && { drops: r.drops }) });
  }
  const muscles = [...new Set(rows.map((r) => r.primary_muscle))];
  // Una descarga no cuenta para los rangos.
  const around = rows.length && !rows[0].deload ? await ranksAround(db, date) : null;
  return {
    lifts: [...byVariant.values()],
    muscles,
    time: workTime([...rows.map((r) => r.created_at), ...warmups.map((w) => w.createdAt)]),
    ranks: around ? rankNews(muscles.map(rankSource), around.before, around.after) : [],
  };
}
