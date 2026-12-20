/// <reference types="node" />
import { getMachineInfo, setMachineNote, setMachinePhoto } from '../machine';
import { migrate } from '../migrations';
import { openTestDatabase } from '../testing/node-sqlite';

const NOW = '2026-12-20T15:00:00.000Z';
const V = 'press-banca.barra';

describe('foto y nota de la máquina', () => {
  it('guarda, cambia y quita la foto y la nota', async () => {
    const db = openTestDatabase();
    await migrate(db);
    expect(await getMachineInfo(db, V)).toEqual({ photo: null, note: '' });

    await setMachinePhoto(db, V, 'AAAA', NOW);
    await setMachinePhoto(db, V, 'BBBB', NOW);
    await setMachineNote(db, V, 'asiento en 4');
    expect(await getMachineInfo(db, V)).toEqual({ photo: 'data:image/jpeg;base64,BBBB', note: 'asiento en 4' });

    await setMachinePhoto(db, V, null, NOW);
    await setMachineNote(db, V, '   ');
    expect(await getMachineInfo(db, V)).toEqual({ photo: null, note: '' });
  });
});
