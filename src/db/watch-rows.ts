// Un entreno del reloj tal como está guardado.
import type { WatchWorkout } from '@/domain/watch';

export const WATCH_COLUMNS = `id, kind, started_at AS startedAt, ended_at AS endedAt, avg_bpm AS avgBpm, max_bpm AS maxBpm, kcal,
  distance_m AS distanceM, steps, has_route AS hasRoute`;

export type WatchRow = Omit<WatchWorkout, 'startedAt' | 'endedAt' | 'hasRoute'> & {
  startedAt: string;
  endedAt: string;
  hasRoute: number;
};

export const readWatchRow = (r: WatchRow): WatchWorkout => ({
  ...r,
  startedAt: Date.parse(r.startedAt),
  endedAt: Date.parse(r.endedAt),
  hasRoute: r.hasRoute === 1,
});
