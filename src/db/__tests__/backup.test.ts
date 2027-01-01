/// <reference types="node" />
import { exportData, getBackupStatus, getSnapshotDate, importData, markExported, undoImport } from '../backup';
import { setAutoBackup } from '../auto-backup';
import { getMachineInfo, setMachineNote, setMachinePhoto } from '../machine';
import { migrate } from '../migrations';
import { listGoals, saveGoal } from '../progress';
import { addSet } from '../session';
import { getSetting, setSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const NOW = '2026-12-20T15:00:00.000Z';

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
const log = (db: Awaited<ReturnType<typeof fresh>>, date: string, weightKg: number) =>
  addSet(db, {
    date,
    routineDayId: null,
    scheduledExerciseId: null,
    exerciseId: 'press-banca',
    variantId: 'press-banca.barra',
    weightKg,
    reps: 5,
    rir: null,
  });
const count = async (db: Awaited<ReturnType<typeof fresh>>, table: string) =>
  (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`))!.n;

describe('copia de seguridad', () => {
  it('lo exportado en un celular queda igual en otro', async () => {
    const a = await fresh();
    await log(a, '2026-12-07', 80);
    await log(a, '2026-12-14', 85);
    await saveGoal(a, { variantId: 'press-banca.barra', targetKg: 100, deadline: null }, '2026-12-14');
    await setSetting(a, 'rest_autostart', '0');
    await setMachinePhoto(a, 'press-banca.barra', 'AAAA', NOW);
    await setMachineNote(a, 'press-banca.barra', ' banco en 3 ');
    const copy = JSON.parse(JSON.stringify(await exportData(a, NOW)));

    const b = await fresh();
    await log(b, '2026-12-01', 50); // lo que había en el otro celular se reemplaza
    await importData(b, copy, NOW);
    expect(await count(b, 'exercise_set')).toBe(2);
    expect(await count(b, 'session')).toBe(2);
    expect((await listGoals(b))[0].goal).toMatchObject({ targetKg: 100, deadline: null });
    expect(await getSetting(b, 'rest_autostart')).toBe('0');
    expect(await count(b, 'exercise')).toBe(await count(a, 'exercise'));
    expect(await getMachineInfo(b, 'press-banca.barra')).toMatchObject({
      photo: 'data:image/jpeg;base64,AAAA',
      note: 'banco en 3',
    });

    // Deshacer vuelve a lo que había antes de importar.
    expect(await getSnapshotDate(b)).toBe(NOW);
    expect(await undoImport(b)).toBe(true);
    expect(await count(b, 'exercise_set')).toBe(1);
    expect(await count(b, 'goal')).toBe(0);
    expect(await getSnapshotDate(b)).toBeNull();
  });

  it('una copia vieja sin metas se importa, y una dañada no cambia nada', async () => {
    const a = await fresh();
    await log(a, '2026-12-07', 80);
    const copy = await exportData(a, NOW);
    const old = { ...copy, schemaVersion: 6, tables: { ...copy.tables, goal: undefined } };

    const b = await fresh();
    await saveGoal(b, { variantId: 'press-banca.barra', targetKg: 100, deadline: null }, '2026-12-14');
    await importData(b, old, NOW);
    expect(await count(b, 'exercise_set')).toBe(1);
    expect(await count(b, 'goal')).toBe(0);

    const broken = {
      ...copy,
      tables: { ...copy.tables, exercise_set: [{ ...copy.tables.exercise_set![0], variant_id: 'no-existe' }] },
    };
    await expect(importData(b, broken, NOW)).rejects.toThrow();
    expect(await count(b, 'exercise_set')).toBe(1);
  });

  it('aviso: avisa sin copia y se calla al exportar', async () => {
    const db = await fresh();
    await log(db, '2026-12-01', 80);
    expect((await getBackupStatus(db, '2026-12-20')).remind).toBe(true);
    const later = new Date().toISOString(); // después de anotar la serie
    await markExported(db, later);
    expect(await getBackupStatus(db, '2027-01-10')).toEqual({
      lastBackup: later,
      remind: false,
      outside: null,
      onlyHere: false,
    });
  });

  it('dice si la automática solo está en este celular', async () => {
    const db = await fresh();
    await log(db, '2026-12-01', 80);
    const onlyHere = async (today: string) => (await getBackupStatus(db, today)).onlyHere;
    await setAutoBackup(db, true, NOW);
    expect(await onlyHere('2026-12-20')).toBe(true);
    await markExported(db, '2026-12-20T12:00:00.000Z', true);
    expect(await onlyHere('2026-12-25')).toBe(false);
    expect(await onlyHere('2027-01-25')).toBe(true);
    await setAutoBackup(db, false, NOW);
    expect(await onlyHere('2027-01-25')).toBe(false);
  });
});
