/// <reference types="node" />
import { exportData, importData } from '@/db/backup';
import { getCloudCode } from '@/db/cloud-code';
import { migrate } from '@/db/migrations';
import { addSet } from '@/db/session';
import { getSetting, setSetting } from '@/db/settings';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { BACKUP_TABLES, type BackupTable, parseBackup } from '@/domain/backup';
import { type CloudCopy, readCloud } from '@/domain/cloud-copy';
import { OPEN } from '@/domain/cloud-parts';
import { es } from '@/i18n/es';

import { cloudText, ensureCode, openCloud, openWithoutCode } from '../cloud-copy';

// El AES de verdad, con el de Node: el de la app solo corre en un aparato o en el navegador.
jest.mock('expo-crypto', () => {
  const c = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  const both = (b: Buffer) => ({ combined: () => b.toString('base64') });
  return {
    randomUUID: () => c.randomUUID(),
    getRandomBytes: (n: number) => new Uint8Array(c.randomBytes(n)),
    CryptoDigestAlgorithm: { SHA256: 'sha256' },
    digestStringAsync: async (_: string, text: string) => c.createHash('sha256').update(text).digest('hex'),
    AESEncryptionKey: { import: async (key: string) => Buffer.from(key, 'hex') },
    AESSealedData: { fromCombined: (text: string) => Buffer.from(text, 'base64') },
    aesEncryptAsync: async (data: Uint8Array, key: Buffer) => {
      const iv = c.randomBytes(12);
      const box = c.createCipheriv('aes-256-gcm', key, iv);
      return both(Buffer.concat([iv, box.update(data), box.final(), box.getAuthTag()]));
    },
    aesDecryptAsync: async (all: Buffer, key: Buffer) => {
      const box = c.createDecipheriv('aes-256-gcm', key, all.subarray(0, 12));
      box.setAuthTag(all.subarray(-16));
      return new Uint8Array(Buffer.concat([box.update(all.subarray(12, -16)), box.final()]));
    },
  };
});

const NOW = '2026-12-20T15:00:00.000Z';
const SECRET = 'SECRETO';

/** Lo que va cerrado a propósito. Una columna nueva hay que ponerla aquí o en `OPEN`. */
const CLOSED: Partial<Record<BackupTable, string>> = {
  variant: 'photo_uri setup_note',
  variant_photo: 'variant_id data updated_at',
  scheduled_exercise: 'note',
  body_weight: 'date weight_kg created_at',
  body_measure: 'kind date cm created_at',
  discomfort: 'id part side level since note checked ended created_at',
  discomfort_level: 'discomfort_id date level',
  discomfort_exercise: 'discomfort_id exercise_id bothers',
  indication: 'id kind muscle exercise_id max_kg unit text until created_at',
  outing_track: 'outing_id climb_m path file_ended_at fills filled_m',
  watch_workout: 'id kind date started_at ended_at avg_bpm max_bpm kcal distance_m steps has_route',
  watch_outing: 'started_at ended_at outing_id added',
  exercise_note: 'variant_id date text kept',
  day_note: 'date text',
};

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

/** Con algo en cada parte cerrada, marcado con SECRETO donde cabe un texto. */
async function full() {
  const db = await fresh();
  await addSet(db, {
    date: '2026-12-14',
    routineDayId: null,
    scheduledExerciseId: null,
    exerciseId: 'press-banca',
    variantId: 'press-banca.barra',
    weightKg: 85,
    reps: 5,
    rir: null,
  });
  await db.execAsync(`
    UPDATE variant SET setup_note = '${SECRET}', photo_uri = '${SECRET}' WHERE id = 'press-banca.barra';
    UPDATE scheduled_exercise SET note = '${SECRET}' WHERE id = (SELECT MAX(id) FROM scheduled_exercise);
    INSERT INTO variant_photo VALUES ('press-banca.barra', '${SECRET}', '${NOW}');
    INSERT INTO body_weight (date, weight_kg, created_at) VALUES ('2026-12-14', 74.321, '${NOW}');
    INSERT INTO day_note VALUES ('2026-12-14', '${SECRET}');
    INSERT INTO exercise_note (variant_id, date, text) VALUES ('press-banca.barra', '2026-12-14', '${SECRET}');
    INSERT INTO outing (id, sport, date, duration_sec, distance_m, created_at) VALUES ('s1', 'running', '2026-12-14', 1800, 5000, '${NOW}');
    INSERT INTO outing_track (outing_id, path) VALUES ('s1', '${SECRET}');
  `);
  await setSetting(db, 'profile_birth_date', SECRET);
  await setSetting(db, 'rest_normal', '105');
  return db;
}
const count = async (db: Awaited<ReturnType<typeof fresh>>, table: string) =>
  (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`))!.n;
const read = (text: string) => readCloud(text) as CloudCopy;

describe('copia en la nube', () => {
  it('toda tabla y columna está dicha: abierta o cerrada', async () => {
    const db = await fresh();
    for (const t of BACKUP_TABLES) {
      const real = (await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name);
      const said = `${OPEN[t] ?? ''} ${CLOSED[t] ?? ''}`.trim().split(/\s+/);
      expect([t, ...said.sort()]).toEqual([t, ...real.sort()]);
    }
  });

  it('con el código vuelve todo igual', async () => {
    const a = await full();
    const code = await ensureCode(a);
    const copy = await exportData(a, NOW);
    const back = await openCloud(read(await cloudText(copy, code)), code);

    const b = await fresh();
    await importData(b, back!, NOW);
    const again = await exportData(b, NOW);
    const byKey = (rows: unknown[] = []) => rows.map((r) => JSON.stringify(Object.entries(r as object).sort())).sort();
    for (const t of BACKUP_TABLES) {
      if (t !== 'setting') expect([t, byKey(again.tables[t])]).toEqual([t, byKey(copy.tables[t])]);
    }
    expect(await getSetting(b, 'profile_birth_date')).toBe(SECRET);
    expect(await getSetting(b, 'rest_normal')).toBe('105');
  });

  it('lo delicado y el código no se leen en lo que se sube', async () => {
    const db = await full();
    const code = await ensureCode(db);
    const text = await cloudText(await exportData(db, NOW), code);
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain('74.321');
    expect(text).not.toContain('profile_');
    expect(text).not.toContain(code);
    // Tampoco va en las copias de siempre, ni lo cambia importar una.
    expect(JSON.stringify(await exportData(db, NOW))).not.toContain(code);
    await importData(db, await exportData(await fresh(), NOW), NOW);
    expect(await getCloudCode(db)).toBe(code);
  });

  it('sin el código vuelven los entrenos y lo demás queda vacío', async () => {
    const a = await full();
    const text = await cloudText(await exportData(a, NOW), await ensureCode(a));
    const half = openWithoutCode(read(text));
    expect(parseBackup(JSON.stringify(half), half.schemaVersion, es)).toMatchObject({ ok: true });

    const b = await fresh();
    await importData(b, half, NOW);
    expect([await count(b, 'exercise_set'), await count(b, 'outing')]).toEqual([1, 1]);
    for (const t of ['body_weight', 'day_note', 'exercise_note', 'outing_track', 'variant_photo'])
      expect([t, await count(b, t)]).toEqual([t, 0]);
    expect(await getSetting(b, 'rest_normal')).toBe('105');
  });

  it('otro código no la abre, y no sirve juntar dos copias', async () => {
    const db = await full();
    const code = await ensureCode(db);
    const one = read(await cloudText(await exportData(db, NOW), code));
    const other = read(await cloudText(await exportData(db, '2026-12-21T15:00:00.000Z'), code));
    expect(await openCloud(one, '0'.repeat(20))).toBeNull();
    expect(await openCloud({ ...one, closed: other.closed }, code)).toBeNull();
    expect(await openCloud({ ...one, closed: 'AAAA' }, code)).toBeNull();
  });

  it('el código no cambia al pedirlo otra vez, ni dos veces a la vez', async () => {
    const db = await fresh();
    const [a, b] = await Promise.all([ensureCode(db), ensureCode(db)]);
    expect(b).toBe(a);
    expect(await ensureCode(db)).toBe(a);
  });
});
