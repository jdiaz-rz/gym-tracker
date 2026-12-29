// Todos los avisos pendientes, de cualquier deporte, y los que ya se vieron. Cada uno sale de lo mismo que lo muestra.
import type { SQLiteDatabase } from 'expo-sqlite';

import { needsCheck } from '@/domain/discomfort';
import { type NoticeGroup, type Pending, keysOf } from '@/domain/notices';
import { OUTING_SPORTS } from '@/domain/sports';
import { missedDays, weekStartOf } from '@/domain/week';

import { getAutoBackup } from './auto-backup';
import { getBackupStatus, hasTrained } from './backup';
import { loadBody } from './discomfort';
import { getMonthOffer } from './month';
import { loadOutingWeek } from './outing-week';
import { loadPlateaus } from './plateau';
import { getSetting, setSetting } from './settings';
import { settleWatchOutings } from './watch-outings';
import { loadWeekState } from './week';
import { getYearOffer } from './year';

const SEEN = 'notices_seen';

async function gymNotices(db: SQLiteDatabase, today: string): Promise<string[][]> {
  const [state, body, month] = [
    await loadWeekState(db, today),
    await loadBody(db, today),
    await getMonthOffer(db, today),
  ];
  const all: string[][] = [];
  if (state) {
    const { week, routine } = state;
    const now = week.cycle?.now;
    if (now?.kind === 'dia' && now.dueSince && !week.hasSetsToday && week.todayDay?.id === now.dayId)
      all.push([`dia:${now.dueSince}:${now.dayId}`]);
    all.push(missedDays(week.plan, week.done, week.today).map((d) => `dia:${d.date}:${d.dayId}`));
    const { many, stuck } = await loadPlateaus(db, {
      routine,
      deloading: week.deload !== null,
      flags: body.flags,
      today,
    });
    if (many) all.push([...new Set(stuck.map((s) => `estancado:${s.exerciseId}`))]);
    if (week.deload) all.push([`descarga:${week.deload.start}`]);
  }
  const due = body.discomforts.find((d) => needsCheck(d, today));
  if (due) all.push([`molestia:${due.id}:${due.checked}`]);
  const year = await getYearOffer(db, today);
  if (year) all.push([`anio:${year}`]);
  if (month) all.push([`mes:${month}`]);
  return all;
}

async function dataNotices(db: SQLiteDatabase, today: string, canAuto: boolean): Promise<string[][]> {
  const auto = await getAutoBackup(db);
  if (canAuto && auto.on === null && (await hasTrained(db))) return [['copia_sola']];
  if (canAuto && auto.on && auto.failed) return [[`copia_fallida:${auto.last}`]];
  const status = await getBackupStatus(db, today);
  if (!status.remind) return [];
  const last = status.outside ? status.outside.shared : status.lastBackup;
  return [[`copia:${last}:${await getSetting(db, 'backup_snooze')}`]];
}

/** `canAuto`: este aparato puede guardar la copia automática. */
export async function loadNotices(db: SQLiteDatabase, today: string, canAuto: boolean): Promise<Pending[]> {
  const pending: Pending[] = [];
  const add = (group: NoticeGroup, all: string[][]) =>
    pending.push(...all.filter((keys) => keys.length).map((keys) => ({ group, keys })));
  add('gym', await gymNotices(db, today));
  const watch = await settleWatchOutings(db);
  for (const { id } of OUTING_SPORTS) {
    const { advice, loose, hasPlan } = await loadOutingWeek(db, id, today);
    add(id, [
      watch.filter((w) => w.kind === id).map((w) => `reloj:${w.id}`),
      hasPlan && advice ? [`plan:${id}:${advice.kind}:${weekStartOf(today)}`] : [],
      hasPlan && loose ? [`suelta:${loose.id}`] : [],
    ]);
  }
  add('datos', await dataNotices(db, today, canAuto));
  return pending;
}

export async function seenNotices(db: SQLiteDatabase): Promise<Set<string>> {
  return new Set(JSON.parse((await getSetting(db, SEEN)) ?? '[]') as string[]);
}

/** Quedan vistos los de ahora; los que ya no están se olvidan. */
export async function markNoticesSeen(db: SQLiteDatabase, pending: Pending[]): Promise<void> {
  const next = JSON.stringify(keysOf(pending).sort());
  if (next !== ((await getSetting(db, SEEN)) ?? '[]')) await setSetting(db, SEEN, next);
}
