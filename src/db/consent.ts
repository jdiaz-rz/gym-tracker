// Los permisos para guardar datos: el general y el de salud. Medidas y fotos (`body-log.ts`) y el reloj (`watch.ts`) llevan el suyo.
import type { SQLiteDatabase } from 'expo-sqlite';

import { CONSENT_VERSIONS, type Consent, type ConsentId, isGiven } from '@/domain/privacy';

import { CLOUD_CONSENT, DATA_CONSENT } from './auto-backup';
import { editSnapshot } from './backup';
import { dropOldCopies, getCloudState } from './cloud-code';
import { deleteAllDiscomforts } from './discomfort';
import { deleteBodyWeights } from './profile';
import { getSetting, setSetting } from './settings';

/** El general y el de la nube son de este celular: importar una copia no los cambia (`keepingOwn`). El de salud viaja con esos datos. */
export const CONSENT_KEYS: Record<ConsentId, string> = {
  datos: DATA_CONSENT,
  salud: 'health_consent',
  nube: CLOUD_CONSENT,
};

export async function getConsent(db: SQLiteDatabase, id: ConsentId): Promise<Consent | null> {
  const saved = await getSetting(db, CONSENT_KEYS[id]);
  return saved ? (JSON.parse(saved) as Consent) : null;
}

export const hasConsent = async (db: SQLiteDatabase, id: ConsentId): Promise<boolean> =>
  isGiven(id, await getConsent(db, id));

export async function giveConsent(db: SQLiteDatabase, id: ConsentId, nowIso: string): Promise<void> {
  const consent: Consent = { version: CONSENT_VERSIONS[id], at: nowIso, until: null };
  await setSetting(db, CONSENT_KEYS[id], JSON.stringify(consent));
}

/** El aviso general. A quien ya sube su copia también le dice que sigue allá: se acepta junto. */
export async function giveDataConsent(db: SQLiteDatabase, nowIso: string): Promise<void> {
  const { user } = await getCloudState(db);
  await giveConsent(db, 'datos', nowIso);
  if (user) await giveConsent(db, 'nube', nowIso);
}

/** Queda anotado hasta cuándo valió. */
export async function endConsent(db: SQLiteDatabase, id: ConsentId, nowIso: string): Promise<void> {
  const consent = await getConsent(db, id);
  if (consent && !consent.until) await setSetting(db, CONSENT_KEYS[id], JSON.stringify({ ...consent, until: nowIso }));
}

/** Quita el permiso de salud y borra lo que se guardó con él. */
export async function withdrawHealth(db: SQLiteDatabase, nowIso: string): Promise<void> {
  await deleteBodyWeights(db);
  await deleteAllDiscomforts(db);
  await endConsent(db, 'salud', nowIso);
  await dropOldCopies(db);
  // «Deshacer importación» no debe traer de vuelta un permiso que ya se quitó.
  await editSnapshot(db, (tables) => {
    tables.setting = (tables.setting ?? []).filter((r) => r.key !== CONSENT_KEYS.salud);
  });
}

/** El permiso que falta por lo que ya hay guardado, o null. */
export async function missingConsent(db: SQLiteDatabase): Promise<ConsentId | null> {
  if (!(await hasConsent(db, 'datos'))) return 'datos';
  if (await hasConsent(db, 'salud')) return null;
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT EXISTS (SELECT 1 FROM body_weight) OR EXISTS (SELECT 1 FROM discomfort) OR EXISTS (SELECT 1 FROM indication) AS n`,
  );
  return row?.n ? 'salud' : null;
}

export type Stored = Record<
  'sessions' | 'outings' | 'weights' | 'discomforts' | 'indications' | 'measures' | 'watch',
  number
>;

/** Cuánto hay guardado de cada cosa. */
export async function countStored(db: SQLiteDatabase): Promise<Stored> {
  return (await db.getFirstAsync<Stored>(
    `SELECT (SELECT COUNT(DISTINCT session_id) FROM exercise_set) AS sessions, (SELECT COUNT(*) FROM outing) AS outings,
            (SELECT COUNT(*) FROM body_weight) AS weights,
            (SELECT COUNT(*) FROM discomfort) AS discomforts, (SELECT COUNT(*) FROM indication) AS indications,
            (SELECT COUNT(*) FROM body_measure) AS measures, (SELECT COUNT(*) FROM watch_workout) AS watch`,
  ))!;
}
