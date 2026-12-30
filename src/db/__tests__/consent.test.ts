/// <reference types="node" />
import type { SQLiteDatabase } from 'expo-sqlite';

import { es } from '@/i18n/es';
import { parseBackup } from '@/domain/backup';
import { CONSENT_VERSIONS, isGiven } from '@/domain/privacy';

import { exportData, importData, schemaVersion, undoImport } from '../backup';
import { countStored, getConsent, giveConsent, hasConsent, missingConsent, withdrawHealth } from '../consent';
import { addIndication, saveDiscomfort } from '../discomfort';
import { migrate } from '../migrations';
import { getProfile, listBodyWeights, logBodyWeight, setGoal } from '../profile';
import { resetDatabase } from '../reset';
import { getActiveRoutine } from '../routine';
import { setSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';
import { markWelcomed, needsWelcome } from '../welcome';

jest.mock('expo-sqlite', () => ({}));
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const [DAY, NOW, LATER] = ['2026-12-21', '2026-12-21T15:00:00.000Z', '2026-12-28T15:00:00.000Z'];

async function open(): Promise<SQLiteDatabase> {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
const copyOf = async (db: SQLiteDatabase) => {
  const parsed = parseBackup(JSON.stringify(await exportData(db, NOW)), await schemaVersion(db), es);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.backup;
};
const discomfort = { part: 'pecho', side: null, level: 3, since: DAY, note: '' } as unknown as Parameters<
  typeof saveDiscomfort
>[1];

describe('permisos para guardar datos', () => {
  it('guarda la fecha y la versión de lo que se aceptó', async () => {
    const db = await open();
    expect(await missingConsent(db)).toBe('datos');
    await giveConsent(db, 'datos', NOW);
    expect(await getConsent(db, 'datos')).toEqual({ version: CONSENT_VERSIONS.datos, at: NOW, until: null });
    expect(await missingConsent(db)).toBeNull();
  });

  it('vuelve a preguntar si cambió la versión o si se quitó', () => {
    expect(isGiven('datos', { version: CONSENT_VERSIONS.datos, at: NOW, until: null })).toBe(true);
    expect(isGiven('datos', { version: CONSENT_VERSIONS.datos - 1, at: NOW, until: null })).toBe(false);
    expect(isGiven('salud', { version: CONSENT_VERSIONS.salud, at: NOW, until: LATER })).toBe(false);
  });

  it('pide el de salud solo si ya hay peso, molestias o indicaciones', async () => {
    for (const log of [
      (db: SQLiteDatabase) => logBodyWeight(db, DAY, 70),
      (db: SQLiteDatabase) => saveDiscomfort(db, discomfort, DAY),
      (db: SQLiteDatabase) => addIndication(db, { kind: 'nota', text: 'x', until: null } as never),
    ]) {
      const db = await open();
      await giveConsent(db, 'datos', NOW);
      await log(db);
      expect(await missingConsent(db)).toBe('salud');
      await giveConsent(db, 'salud', NOW);
      expect(await missingConsent(db)).toBeNull();
    }
  });

  it('al quitar el de salud borra esos datos, también de «Deshacer importación», y deja lo demás', async () => {
    const db = await open();
    await giveConsent(db, 'datos', NOW);
    await giveConsent(db, 'salud', NOW);
    await logBodyWeight(db, DAY, 70);
    await saveDiscomfort(db, discomfort, DAY);
    await setGoal(db, 'fuerza');
    await importData(db, await copyOf(db), NOW);
    await withdrawHealth(db, LATER);
    expect(await getConsent(db, 'salud')).toMatchObject({ at: NOW, until: LATER });
    expect(await countStored(db)).toMatchObject({ weights: 0, discomforts: 0 });
    expect((await getProfile(db)).goal).toBe('fuerza');
    await undoImport(db);
    expect(await listBodyWeights(db)).toEqual([]);
    expect(await hasConsent(db, 'salud')).toBe(false);
    expect(await hasConsent(db, 'datos')).toBe(true);
  });

  it('una copia no trae el permiso general de otro celular ni quita el de este', async () => {
    const [mine, other] = [await open(), await open()];
    await giveConsent(other, 'datos', NOW);
    await importData(mine, await copyOf(other), NOW);
    expect(await hasConsent(mine, 'datos')).toBe(false);
    await giveConsent(mine, 'datos', LATER);
    await importData(mine, await copyOf(await open()), NOW);
    expect(await getConsent(mine, 'datos')).toMatchObject({ at: LATER });
  });
});

describe('borrar todos mis datos', () => {
  it('deja la base igual que una recién instalada', async () => {
    const [db, fresh] = [await open(), await open()];
    await giveConsent(db, 'datos', NOW);
    await markWelcomed(db);
    await logBodyWeight(db, DAY, 70);
    await saveDiscomfort(db, discomfort, DAY);
    await setSetting(db, 'theme', 'claro');
    await importData(db, await copyOf(db), NOW);
    await resetDatabase(db);

    const names = `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`;
    const tables = await fresh.getAllAsync<{ name: string }>(names);
    expect(await db.getAllAsync(names)).toEqual(tables);
    for (const { name } of tables) {
      const count = (x: SQLiteDatabase) => x.getFirstAsync(`SELECT COUNT(*) AS n FROM "${name}"`);
      expect([name, await count(db)]).toEqual([name, await count(fresh)]);
    }
    expect(await needsWelcome(db)).toBe(true);
    expect(await missingConsent(db)).toBe('datos');
    expect(await getActiveRoutine(db)).not.toBeNull();
    expect(await db.getFirstAsync('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
  });
});
