import { exportData, importData } from '@/db/backup';
import { getCloudCode, getCloudState } from '@/db/cloud-code';
import { getConsent, giveConsent, giveDataConsent, withdrawHealth } from '@/db/consent';
import { migrate } from '@/db/migrations';
import { logBodyWeight } from '@/db/profile';
import { addSet } from '@/db/session';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { type CloudCopy, readCloud } from '@/domain/cloud-copy';
import { POLICY } from '@/domain/privacy';

import { ensureCode, openCloud } from '../cloud-copy';
import { drop, keep, kept } from '../cloud-keep';
import {
  getSession,
  listCloudCopies,
  readCloudCopy,
  saveCloudCopy,
  signIn,
  signOut,
  whoUploads,
} from '../cloud-server';
import { cloudFate, deleteCloud, leaveCloud, runCloud, startUploading } from '../cloud-sync';
import { fakeCloud } from '../testing/fake-cloud';

jest.mock('expo-crypto', () => jest.requireActual('../testing/node-crypto'));
jest.mock('@/ui/cloud-keep', () => ({ ...jest.requireActual('../cloud-keep.web'), CAN_KEEP: true }));

let cloud = fakeCloud();

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  await giveConsent(db, 'nube', '2026-12-14T10:00:00.000Z');
  return db;
}
type Db = Awaited<ReturnType<typeof fresh>>;

const train = (db: Db, reps: number) =>
  addSet(db, {
    date: '2026-12-14',
    routineDayId: null,
    scheduledExerciseId: null,
    exerciseId: 'press-banca',
    variantId: 'press-banca.barra',
    weightKg: 85,
    reps,
    rir: null,
  });

const inside = async () => {
  const db = await fresh();
  await signIn('bueno');
  await startUploading(db);
  return db;
};
const why = (p: Promise<unknown>) =>
  p.then(
    () => 'pasó',
    (e) => e.why,
  );

beforeEach(async () => {
  await signOut();
  await drop('cloud_device');
  cloud = fakeCloud();
  global.fetch = cloud.answer as never;
});

it('sin haber entrado no se pide nada', async () => {
  await runCloud(await fresh());
  expect(cloud.s.asked).toEqual([]);
});

it('entrar no sube nada hasta que la persona decide', async () => {
  const db = await fresh();
  await signIn('bueno');
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(0);
  expect(await whoUploads()).toBe('nadie');
});

it('sube al empezar y después solo si algo cambió, y la copia se abre con el código', async () => {
  const db = await inside();
  expect(cloud.s.copies).toHaveLength(1);
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(1);
  await train(db, 8);
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(2);
  expect(await getCloudState(db)).toMatchObject({ user: 'ana', failed: null, last: cloud.s.copies[0].created_at });
  const [newest] = await listCloudCopies();
  const file = readCloud((await readCloudCopy(newest.id))!) as CloudCopy;
  const back = (await openCloud(file, await ensureCode(db)))!;
  expect(back.tables.exercise_set).toHaveLength(1);
});

it('quedan las tres últimas', async () => {
  const db = await inside();
  for (const reps of [1, 2, 3, 4]) {
    await train(db, reps);
    await runCloud(db);
  }
  expect(cloud.s.copies).toHaveLength(3);
});

it('sin internet lo anota, no pierde la sesión y sube cuando vuelve', async () => {
  const db = await inside();
  await train(db, 8);
  cloud.s.online = false;
  await runCloud(db);
  expect((await getCloudState(db)).failed).toBe('internet');
  cloud.s.online = true;
  await runCloud(db);
  expect((await getCloudState(db)).failed).toBeNull();
  expect(cloud.s.copies).toHaveLength(2);
});

it.each([429, 500, 503])('si el servidor responde %i no saca a nadie', async (status) => {
  const db = await inside();
  await train(db, 8);
  cloud.s.down = status;
  await runCloud(db);
  expect((await getCloudState(db)).failed).toBe('servidor');
  expect(await getSession()).not.toBeNull();
});

it('con el pase vencido lo renueva una sola vez, aunque se pidan dos cosas a la vez', async () => {
  await inside();
  cloud.s.access = 'vencido';
  cloud.s.asked = [];
  expect(await Promise.all([whoUploads(), listCloudCopies()])).toEqual(['este', expect.any(Array)]);
  expect(cloud.s.asked.filter((a) => a.startsWith('token'))).toHaveLength(1);
});

it('si cerraron la sesión desde afuera, pide volver a entrar y no insiste', async () => {
  const db = await inside();
  await train(db, 8);
  Object.assign(cloud.s, { access: 'x', refresh: 'x' });
  await runCloud(db);
  expect((await getCloudState(db)).failed).toBe('sesion');
  expect(await getSession()).toBeNull();
  cloud.s.asked = [];
  await runCloud(db);
  expect(cloud.s.asked).toEqual([]);
});

it('si otro celular empezó a subir, este para hasta que se decida', async () => {
  const db = await inside();
  cloud.s.device = 'otro';
  await train(db, 8);
  await runCloud(db);
  expect((await getCloudState(db)).failed).toBe('otro-celular');
  cloud.s.asked = [];
  await runCloud(db);
  expect(cloud.s.asked).toEqual([]);
  expect(await whoUploads()).toBe('otro');
  await startUploading(db);
  expect(await whoUploads()).toBe('este');
  expect(cloud.s.copies).toHaveLength(2);
});

it('una app recién instalada no sube nada encima, aunque el iPhone conserve la sesión', async () => {
  await inside();
  const before = cloud.s.copies;
  await runCloud(await fresh());
  expect(await getSession()).not.toBeNull();
  expect(cloud.s.copies).toBe(before);
});

it('si entró otra persona, los datos no se van a su cuenta', async () => {
  const db = await inside();
  cloud.s.user = 'beto';
  await signIn('bueno');
  await train(db, 8);
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(1);
  expect((await getCloudState(db)).failed).toBe('sesion');
});

it('importar una copia no cambia la cuenta ni el código, y sube lo nuevo', async () => {
  const db = await inside();
  const code = await ensureCode(db);
  const other = await fresh();
  await train(other, 5);
  await importData(db, await exportData(other, '2026-12-20T15:00:00.000Z'), '2026-12-20T16:00:00.000Z');
  expect(await ensureCode(db)).toBe(code);
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(2);
});

it('salir quita la sesión y deja de subir, aunque no haya internet', async () => {
  const db = await inside();
  cloud.s.online = false;
  await leaveCloud(db);
  cloud.s.online = true;
  expect(await getSession()).toBeNull();
  await train(db, 8);
  cloud.s.asked = [];
  await runCloud(db);
  expect(cloud.s.asked).toEqual([]);
});

it('borrar la cuenta vacía la nube, olvida el código y deja lo del celular', async () => {
  const db = await inside();
  await train(db, 8);
  await deleteCloud(db);
  expect(cloud.s).toMatchObject({ deleted: true, copies: [], device: null });
  expect([await getSession(), await kept('cloud_device'), await getCloudCode(db)]).toEqual([null, null, null]);
  expect((await getCloudState(db)).user).toBeNull();
  expect((await exportData(db, '2026-12-20T15:00:00.000Z')).tables.exercise_set).toHaveLength(1);
  cloud.s.asked = [];
  await runCloud(db);
  expect(cloud.s.asked).toEqual([]);
});

it('espera la copia que se está subiendo, para que no quede una después de borrar', async () => {
  const db = await inside();
  await train(db, 8);
  await Promise.all([runCloud(db), deleteCloud(db)]);
  expect(cloud.s.asked.slice(-2)).toEqual(['rpc/save_copy', 'rpc/delete_account']);
  expect(cloud.s.copies).toEqual([]);
});

it('si no hay internet no se borra nada y se puede repetir', async () => {
  const db = await inside();
  cloud.s.online = false;
  expect(await why(deleteCloud(db))).toBe('internet');
  cloud.s.online = true;
  expect((await getCloudState(db)).user).toBe('ana');
  expect(await getCloudCode(db)).not.toBeNull();
  await deleteCloud(db);
  expect(cloud.s.deleted).toBe(true);
});

it('si otro celular la tomó mientras se confirmaba, al borrar todo no se toca', async () => {
  const db = await inside();
  cloud.s.device = 'otro';
  expect(await why(deleteCloud(db, true))).toBe('otro-celular');
  expect(cloud.s.copies).toHaveLength(1);
});

it('al borrar todo, la cuenta solo se va si es de este celular', async () => {
  const db = await fresh();
  expect(await cloudFate(db)).toBe('nada');
  await signIn('bueno');
  expect(await cloudFate(db)).toBe('otro');
  await startUploading(db);
  expect(await cloudFate(db)).toBe('borrar');
  // Otro celular empezó a subir y este todavía no se ha enterado.
  cloud.s.device = 'otro';
  expect(await cloudFate(db)).toBe('otro');
  cloud.s.online = false;
  expect(await cloudFate(db)).toBe('borrar');
  cloud.s.online = true;
  // La sesión es de otra persona: no se borra la de ella.
  cloud.s.user = 'beto';
  await signIn('bueno');
  expect(await cloudFate(db)).toBe('cerrada');
  Object.assign(cloud.s, { access: 'x', refresh: 'x' });
  expect(await cloudFate(db)).toBe('cerrada');
});

it('el servidor guarda qué política se aceptó, antes que los datos y una sola vez', async () => {
  const db = await inside();
  expect(cloud.s.asked.slice(-2)).toEqual(['rpc/accept_policy', 'rpc/save_copy']);
  expect(cloud.s.policy).toBe(POLICY.version);
  await train(db, 8);
  cloud.s.asked = [];
  await runCloud(db);
  expect(cloud.s.asked).toEqual(['rpc/save_copy']);
});

it('con una política nueva no sube nada hasta que se acepte', async () => {
  const db = await inside();
  await db.runAsync(
    `UPDATE setting SET value = ? WHERE key = 'cloud_consent'`,
    JSON.stringify({ version: POLICY.version - 1, at: '2026-12-01T10:00:00.000Z', until: null }),
  );
  await train(db, 8);
  cloud.s.asked = [];
  await runCloud(db);
  expect(cloud.s.asked).toEqual([]);
  await giveDataConsent(db, '2026-12-21T10:00:00.000Z');
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(2);
});

it('aceptar el aviso general no autoriza la nube a quien no tiene cuenta', async () => {
  const db = openTestDatabase();
  await migrate(db);
  await giveDataConsent(db, '2026-12-21T10:00:00.000Z');
  expect(await getConsent(db, 'nube')).toBeNull();
});

it('al quitar el permiso de salud se van de la nube las copias que lo traían, aunque falle la primera vez', async () => {
  const db = await inside();
  await logBodyWeight(db, '2026-12-14', 70);
  await runCloud(db);
  await train(db, 8);
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(3);
  await withdrawHealth(db, '2026-12-21T10:00:00.000Z');
  cloud.s.online = false;
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(3);
  cloud.s.online = true;
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(1);
  const backup = await openCloud(readCloud(cloud.s.copies[0].content) as CloudCopy, await ensureCode(db));
  expect(backup!.tables.body_weight).toEqual([]);
  cloud.s.asked = [];
  await runCloud(db);
  expect(cloud.s.asked).toEqual([]);
});

it('al borrar la cuenta queda anotado hasta cuándo valió el permiso', async () => {
  const db = await inside();
  await deleteCloud(db);
  expect((await getConsent(db, 'nube'))!.until).not.toBeNull();
});

it('no entra con un pase malo, no manda una copia gigante y aguanta un almacén dañado', async () => {
  expect(await why(signIn('malo'))).toBe('sesion');
  await inside();
  cloud.s.asked = [];
  expect(await why(saveCloudCopy('x'.repeat(5_000_001), []))).toBe('grande');
  expect(cloud.s.asked).toEqual([]);
  await keep('cloud_session', '{roto');
  expect(await getSession()).toBeNull();
});

it('lo guardado para seguir adentro no lleva el pase de una hora', async () => {
  await inside();
  expect(Object.keys(JSON.parse((await kept('cloud_session'))!)).sort()).toEqual(['email', 'refresh', 'user']);
});
