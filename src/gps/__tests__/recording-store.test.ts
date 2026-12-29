/// <reference types="node" />
import { openTestDatabase } from '@/db/testing/node-sqlite';

import { loadRecording, savePause, saveStart } from '../recording-store';

const mockDb = openTestDatabase();
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => mockDb,
  deleteDatabaseAsync: async () => undefined,
}));

const rec = { sport: 'running', startedAt: 1000, pauses: [] } as const;

const off = { alerts: false, autoPause: false, voice: false, targetAlert: true, intervals: null, ends: [] };

it('una base de antes sigue sirviendo, con la salida que estaba grabando', async () => {
  await mockDb.execAsync(`
    CREATE TABLE run (
      id INTEGER PRIMARY KEY CHECK (id = 1), sport TEXT NOT NULL, started_at INTEGER NOT NULL, alerts INTEGER NOT NULL);
    INSERT INTO run VALUES (1, 'running', 1000, 1);
  `);
  expect(await loadRecording()).toEqual({ rec, ...off, alerts: true, target: null });

  for (const target of [
    { distanceM: 5000, durationSec: null },
    { distanceM: null, durationSec: 2400 },
    null,
  ] as const) {
    await saveStart({ rec: { ...rec, pauses: [] }, ...off, target });
    expect(await loadRecording()).toEqual({ rec, ...off, target });
  }
});

it('guarda cómo se eligió grabar y qué pausas puso la app', async () => {
  await saveStart({ rec: { ...rec, pauses: [] }, ...off, autoPause: true, voice: true, target: null });
  await savePause({ from: 2000, to: null });
  await savePause({ from: 2000, to: 3000 });
  await savePause({ from: 5000, to: null, auto: true });
  expect(await loadRecording()).toMatchObject({
    autoPause: true,
    voice: true,
    rec: {
      pauses: [
        { from: 2000, to: 3000 },
        { from: 5000, to: null, auto: true },
      ],
    },
  });
});
