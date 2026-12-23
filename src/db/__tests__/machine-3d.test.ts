/// <reference types="node" />
import { BODY_3D_KEY, OPEN_3D_KEY, SHEET_3D_KEY, markLoading3D, recoverFrom3D } from '../machine-3d';
import { migrate } from '../migrations';
import { getSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';

describe('seguro del 3D', () => {
  it('no toca nada si el 3D cargó y se cerró bien', async () => {
    const db = openTestDatabase();
    await migrate(db);
    expect(await recoverFrom3D(db)).toBe(false);
    await markLoading3D(db, true);
    await markLoading3D(db, false);
    expect(await recoverFrom3D(db)).toBe(false);
    expect(await getSetting(db, OPEN_3D_KEY)).toBeNull();
  });

  it('si la app se cerró cargándolo, queda apagado y avisa una sola vez', async () => {
    const db = openTestDatabase();
    await migrate(db);
    await markLoading3D(db, true);
    expect(await recoverFrom3D(db)).toBe(true);
    expect(await getSetting(db, OPEN_3D_KEY)).toBe('0');
    expect(await getSetting(db, SHEET_3D_KEY)).toBe('0');
    expect(await getSetting(db, BODY_3D_KEY)).toBe('0');
    expect(await recoverFrom3D(db)).toBe(false);
  });
});
