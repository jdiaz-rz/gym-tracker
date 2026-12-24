/// <reference types="node" />
import { backupSummary } from '@/domain/backup';

import { currentSummary, exportData, getBackupStatus, snoozeReminder } from '../backup';
import { migrate } from '../migrations';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

it('lo que hay ahora se cuenta igual que lo que trae una copia', async () => {
  const db = openTestDatabase();
  await migrate(db);
  expect(await currentSummary(db)).toMatchObject({ sets: 0, sessions: 0, lastSession: null });
  for (const date of ['2026-12-01', '2026-12-03', '2026-12-03']) {
    await addSet(db, {
      date,
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId: 'press-banca',
      variantId: 'press-banca.barra',
      weightKg: 60,
      reps: 8,
      rir: null,
      deload: false,
    });
  }
  const now = await currentSummary(db);
  expect(now).toMatchObject({ sets: 3, sessions: 2, lastSession: '2026-12-03' });
  expect(now).toEqual(backupSummary(await exportData(db, '2026-12-04T00:00:00Z')));
});

it('«Ahora no» calla el aviso y se puede deshacer', async () => {
  const db = openTestDatabase();
  await migrate(db);
  await addSet(db, {
    date: '2026-12-01',
    routineDayId: null,
    scheduledExerciseId: null,
    exerciseId: 'press-banca',
    variantId: 'press-banca.barra',
    weightKg: 60,
    reps: 8,
    rir: null,
    deload: false,
  });
  expect((await getBackupStatus(db, '2026-12-24')).remind).toBe(true);
  await snoozeReminder(db, '2026-12-27');
  expect((await getBackupStatus(db, '2026-12-24')).remind).toBe(false);
  await snoozeReminder(db, null);
  expect((await getBackupStatus(db, '2026-12-24')).remind).toBe(true);
});
