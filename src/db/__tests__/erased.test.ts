/// <reference types="node" />
// Lo que se borra no debe quedar escrito en el archivo de la base.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { migrate } from '../migrations';
import { openTestDatabase } from '../testing/node-sqlite';

test('la base se abre tapando lo borrado', async () => {
  const db = openTestDatabase();
  await migrate(db);
  expect(await db.getFirstAsync('PRAGMA secure_delete')).toEqual({ secure_delete: 1 });
});

test.each([
  ['OFF', true],
  ['ON', false],
])('con secure_delete %s, ¿queda el rastro? %s', (mode, stays) => {
  const folder = mkdtempSync(join(tmpdir(), 'fortka-'));
  const file = join(folder, 'x.db');
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA secure_delete = ${mode}; CREATE TABLE t (x TEXT); INSERT INTO t VALUES ('RASTRO-BORRADO');`);
  db.exec('DELETE FROM t');
  db.close();
  expect(readFileSync(file).includes('RASTRO-BORRADO')).toBe(stays);
  rmSync(folder, { recursive: true });
});
