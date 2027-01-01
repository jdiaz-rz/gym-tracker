// Medidas del cuerpo, cuáles se usan y el permiso para guardarlas. Las fotos van en su propia base (`body-photos.ts`).
import type { SQLiteDatabase } from 'expo-sqlite';

import { MEASURES, type MeasureKind, type Measures, isAdult } from '@/domain/body-log';

import { dropOldCopies } from './cloud-code';
import { editSnapshot } from './backup';
import { erasePhotos } from './body-photos';
import { getProfile } from './profile';
import { getSetting, setSetting } from './settings';

/** Migración 42. */
export async function createBodyMeasures(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE body_measure (
      kind TEXT NOT NULL,
      date TEXT NOT NULL,
      cm REAL NOT NULL CHECK (cm > 0),
      created_at TEXT NOT NULL,
      PRIMARY KEY (kind, date)
    );
  `);
}

/** Sube si cambia lo que se explica antes de activarlo: hay que volver a pedir el permiso. */
export const CONSENT_VERSION = 1;
const ON = 'body_log';
const CONSENT = 'body_log_consent';
const KINDS = 'body_log_measures';

/** Qué aceptó y cuándo; `until`, cuándo lo retiró. */
export type BodyConsent = { version: number; at: string; until: string | null };

export async function getBodyConsent(db: SQLiteDatabase): Promise<BodyConsent | null> {
  const saved = await getSetting(db, CONSENT);
  return saved ? (JSON.parse(saved) as BodyConsent) : null;
}

export type BodyLog = {
  /** Activado, con el permiso de ahora y de una persona mayor de edad. */
  on: boolean;
  /** Alguna vez se activó: puede haber algo guardado. */
  used: boolean;
  birthDate: string | null;
  /** Las que escogió medir. */
  kinds: MeasureKind[];
};

export async function getBodyLog(db: SQLiteDatabase, today: string): Promise<BodyLog> {
  const [on, consent, kinds, profile] = await Promise.all([
    getSetting(db, ON),
    getBodyConsent(db),
    getSetting(db, KINDS),
    getProfile(db),
  ]);
  const chosen = kinds ? (JSON.parse(kinds) as string[]) : [];
  return {
    on: on === '1' && consent?.version === CONSENT_VERSION && isAdult(profile.birthDate, today),
    used: consent !== null,
    birthDate: profile.birthDate,
    kinds: MEASURES.filter((m) => chosen.includes(m)),
  };
}

export async function acceptBodyLog(db: SQLiteDatabase, nowIso: string): Promise<void> {
  const consent: BodyConsent = { version: CONSENT_VERSION, at: nowIso, until: null };
  await db.withTransactionAsync(async () => {
    await setSetting(db, CONSENT, JSON.stringify(consent));
    await setSetting(db, ON, '1');
  });
}

/** Deja de usarse. Lo guardado se queda, salvo con `eraseBodyLog`. */
export async function leaveBodyLog(db: SQLiteDatabase, nowIso: string): Promise<void> {
  const consent = await getBodyConsent(db);
  await setSetting(db, ON, '0');
  if (consent && !consent.until) await setSetting(db, CONSENT, JSON.stringify({ ...consent, until: nowIso }));
  await dropOldCopies(db);
}

export const setMeasureKinds = (db: SQLiteDatabase, kinds: MeasureKind[]) =>
  setSetting(db, KINDS, JSON.stringify(kinds));

/** Todas, de la más antigua a la más nueva. */
export async function listMeasures(db: SQLiteDatabase): Promise<Measures> {
  const rows = await db.getAllAsync<{ kind: MeasureKind; date: string; cm: number }>(
    `SELECT kind, date, cm FROM body_measure ORDER BY date`,
  );
  const all = Object.fromEntries(MEASURES.map((m) => [m, []])) as unknown as Measures;
  for (const { kind, date, cm } of rows) all[kind]?.push({ date, cm });
  return all;
}

/** Si ya había una de esa fecha, la corrige. */
export async function logMeasures(
  db: SQLiteDatabase,
  date: string,
  values: { kind: MeasureKind; cm: number }[],
): Promise<void> {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const { kind, cm } of values)
      await db.runAsync(
        `INSERT INTO body_measure (kind, date, cm, created_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (kind, date) DO UPDATE SET cm = excluded.cm`,
        kind,
        date,
        cm,
        now,
      );
  });
}

export async function deleteMeasure(db: SQLiteDatabase, kind: MeasureKind, date: string): Promise<void> {
  await db.runAsync(`DELETE FROM body_measure WHERE kind = ? AND date = ?`, kind, date);
}

/** Borra todas las medidas y las fotos, también de lo guardado para deshacer una importación, y lo apaga. */
export async function eraseBodyLog(db: SQLiteDatabase, nowIso: string): Promise<void> {
  await erasePhotos();
  await db.withTransactionAsync(async () => {
    await leaveBodyLog(db, nowIso);
    await db.runAsync(`DELETE FROM body_measure`);
    await db.runAsync(`DELETE FROM setting WHERE key = ?`, KINDS);
    await editSnapshot(db, (tables) => {
      tables.body_measure = [];
      tables.setting = (tables.setting ?? []).filter((r) => ![ON, KINDS].includes(String(r.key)));
    });
  });
}
