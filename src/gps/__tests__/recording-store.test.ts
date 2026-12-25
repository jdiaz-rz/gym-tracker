/// <reference types="node" />
import { openTestDatabase } from '@/db/testing/node-sqlite';

import { loadRecording, saveStart } from '../recording-store';

const mockDb = openTestDatabase();
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => mockDb,
  deleteDatabaseAsync: async () => undefined,
}));

const rec = { sport: 'running', startedAt: 1000, pauses: [] } as const;

it('una base de antes del plan de salidas sigue sirviendo, con la salida que estaba grabando', async () => {
  await mockDb.execAsync(`
    CREATE TABLE run (
      id INTEGER PRIMARY KEY CHECK (id = 1), sport TEXT NOT NULL, started_at INTEGER NOT NULL, alerts INTEGER NOT NULL);
    INSERT INTO run VALUES (1, 'running', 1000, 1);
  `);
  expect(await loadRecording()).toEqual({ rec, alerts: true, target: null });

  for (const target of [
    { distanceM: 5000, durationSec: null },
    { distanceM: null, durationSec: 2400 },
    null,
  ] as const) {
    await saveStart({ rec: { ...rec, pauses: [] }, alerts: false, target });
    expect(await loadRecording()).toEqual({ rec, alerts: false, target });
  }
});
