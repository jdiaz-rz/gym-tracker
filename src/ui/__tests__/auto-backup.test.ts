/// <reference types="node" />
import { getAutoBackup, setAutoBackup } from '@/db/auto-backup';
import { exportData, getBackupStatus, importData, markExported } from '@/db/backup';
import { migrate } from '@/db/migrations';
import { addSet } from '@/db/session';
import { getSetting, setSetting } from '@/db/settings';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { parseBackup } from '@/domain/backup';
import { es } from '@/i18n/es';

import { runAutoBackup } from '../auto-backup';

const mockSave = jest.fn(async (name: string, _text: string, _keep: number) => name);
jest.mock('../../../modules/downloads', () => ({
  Downloads: { saveAuto: (name: string, text: string, keep: number) => mockSave(name, text, keep) },
}));
jest.mock('expo-crypto', () => {
  const crypto = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'sha256' },
    randomUUID: () => crypto.randomUUID(),
    digestStringAsync: async (_: string, text: string) => crypto.createHash('sha256').update(text).digest('hex'),
  };
});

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

beforeEach(() => mockSave.mockClear());

describe('copia automática', () => {
  it('apagada o sin responder no guarda nada', async () => {
    const db = await fresh();
    await log(db, '2026-12-20', 80);
    await runAutoBackup(db);
    await setAutoBackup(db, false, NOW);
    await runAutoBackup(db);
    expect(mockSave).not.toHaveBeenCalled();
  });

  it('guarda una que se puede importar, y otra solo si algo cambió', async () => {
    const db = await fresh();
    await log(db, '2026-12-20', 80);
    await setAutoBackup(db, true, NOW);
    await runAutoBackup(db);
    await runAutoBackup(db);
    await runAutoBackup(db);
    expect(mockSave).toHaveBeenCalledTimes(1);
    const [name, text, keep] = mockSave.mock.calls[0];
    expect(name).toMatch(/^fortka-auto-\d{4}-\d{2}-\d{2}\.json$/);
    expect(keep).toBe(5);
    const parsed = parseBackup(text, 99, es);
    expect(parsed.ok && parsed.backup.tables.exercise_set?.length).toBe(1);

    // Mirar otra vista no es un cambio; una serie o un ajuste de verdad, sí.
    await setSetting(db, 'body_mode', 'semana');
    await runAutoBackup(db);
    expect(mockSave).toHaveBeenCalledTimes(1);
    await log(db, '2026-12-20', 85);
    await runAutoBackup(db);
    await setSetting(db, 'calories', '0');
    await runAutoBackup(db);
    expect(mockSave).toHaveBeenCalledTimes(3);
  });

  it('si no se pudo guardar lo dice, y al lograrlo se calla', async () => {
    const db = await fresh();
    await setAutoBackup(db, true, NOW);
    mockSave.mockRejectedValueOnce(new Error('sin espacio'));
    await runAutoBackup(db);
    expect(await getAutoBackup(db)).toMatchObject({ failed: true, last: null });
    await runAutoBackup(db);
    expect((await getAutoBackup(db)).failed).toBe(false);
    expect((await getAutoBackup(db)).last).not.toBeNull();
  });

  it('importar una copia no cambia lo de este celular y guarda los datos nuevos', async () => {
    const other = await fresh();
    await setAutoBackup(other, false, NOW);
    await log(other, '2026-12-10', 60);
    const copy = await exportData(other, NOW);

    const db = await fresh();
    await setAutoBackup(db, true, NOW);
    await runAutoBackup(db);
    await importData(db, copy, NOW);
    expect((await getAutoBackup(db)).on).toBe(true);
    await runAutoBackup(db);
    expect(mockSave).toHaveBeenCalledTimes(2);

    // En uno que no la ha respondido, se pregunta aunque la copia venga de uno que sí.
    const asked = await fresh();
    await importData(asked, copy, NOW);
    expect((await getAutoBackup(asked)).on).toBeNull();
  });

  it('prendida, solo recuerda una fuera del celular y cada 30 días', async () => {
    const db = await fresh();
    await setAutoBackup(db, true, NOW);
    await log(db, '2026-12-20', 80);
    expect(await getBackupStatus(db, '2027-01-10')).toMatchObject({ remind: false, outside: { shared: null } });
    expect((await getBackupStatus(db, '2027-01-19')).remind).toBe(true);
    // Guardarla en el mismo celular no la saca de ahí.
    const later = new Date().toISOString();
    await markExported(db, later);
    expect((await getBackupStatus(db, '2027-01-19')).remind).toBe(true);
    await markExported(db, later, true);
    expect((await getBackupStatus(db, '2027-01-19')).remind).toBe(false);
    expect(await getSetting(db, 'backup_shared')).toBe(later);
  });
});
