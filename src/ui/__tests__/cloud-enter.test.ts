import { currentSummary } from '@/db/backup';
import { codeWasSaved, getCloudCode, getCloudState } from '@/db/cloud-code';
import { giveConsent } from '@/db/consent';
import { migrate } from '@/db/migrations';
import { loadNotices } from '@/db/notices';
import { addSet } from '@/db/session';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { cloudNotice } from '@/domain/cloud-server';
import { es } from '@/i18n/es';

import { type FoundCopy, enterWithGoogle, openFound, settleCloud, takeCopy } from '../cloud-enter';
import { drop } from '../cloud-keep';
import { getSession, signOut, whoUploads } from '../cloud-server';
import { runCloud } from '../cloud-sync';
import { fakeCloud } from '../testing/fake-cloud';

jest.mock('expo-crypto', () => jest.requireActual('../testing/node-crypto'));
jest.mock('@/ui/cloud-keep', () => jest.requireActual('../cloud-keep.web'));
let mockAnswer: unknown;
const mockAsked: string[] = [];
jest.mock('../../../modules/google-sign-in', () => ({
  GoogleSignIn: {
    ask: async (_: string, nonce: string) => {
      mockAsked.push(nonce);
      return mockAnswer;
    },
    forget: async () => undefined,
  },
}));

let cloud = fakeCloud();
const TODAY = '2026-12-21';

async function phone(sets = 0) {
  const db = openTestDatabase();
  await migrate(db);
  await giveConsent(db, 'nube', '2026-12-14T10:00:00.000Z');
  for (let i = 0; i < sets; i++)
    await addSet(db, {
      date: '2026-12-14',
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId: 'press-banca',
      variantId: 'press-banca.barra',
      weightKg: 85,
      reps: 5 + i,
      rir: null,
    });
  await db.runAsync(`INSERT INTO body_weight (date, weight_kg, created_at) VALUES ('2026-12-14', 70, '2026-12-14')`);
  return db;
}
type Db = Awaited<ReturnType<typeof phone>>;
const weights = async (db: Db) => (await db.getAllAsync(`SELECT * FROM body_weight`)).length;
const arrived = async () => undefined;

/** Otro aparato, con la app recién instalada. */
const newPhone = async (sets = 0) => {
  await signOut();
  await drop('cloud_device');
  await enterWithGoogle();
  const db = await phone(sets);
  await db.runAsync(`DELETE FROM body_weight`);
  return db;
};
/** El primer celular ya subió la suya. */
const firstPhone = async () => {
  const db = await phone(3);
  await enterWithGoogle();
  expect(await settleCloud(db)).toBeNull();
  return { db, code: (await getCloudCode(db))! };
};
const asCopy = (found: FoundCopy | null) => found as Exclude<FoundCopy, string>;

beforeEach(async () => {
  await signOut();
  await drop('cloud_device');
  mockAnswer = { token: 'bueno' };
  cloud = fakeCloud();
  global.fetch = cloud.answer as never;
});

it('cerrar la ventana o no tener cuenta no entra ni pide nada al servidor', async () => {
  mockAnswer = null;
  expect(await enterWithGoogle()).toBe('no');
  mockAnswer = { problem: 'sin-cuenta' };
  expect(await enterWithGoogle()).toBe('sin-cuenta');
  expect(cloud.s.asked).toEqual([]);
  expect(await getSession()).toBeNull();
});

it('a Google va el resumen, distinto cada vez', async () => {
  await enterWithGoogle();
  await enterWithGoogle();
  const [a, b] = mockAsked.slice(-2);
  expect(a).toMatch(/^[0-9a-f]{64}$/);
  expect(a).not.toBe(b);
});

it('una cuenta sin copias empieza a subir de una vez', async () => {
  await firstPhone();
  expect(cloud.s.copies).toHaveLength(1);
});

it('salir y volver a entrar en el mismo celular sigue sin preguntar', async () => {
  const { db } = await firstPhone();
  await signOut();
  await enterWithGoogle();
  expect(await settleCloud(db)).toBeNull();
});

it('en un celular nuevo ofrece la copia, y hasta decidir no sube ni cambia quién sube', async () => {
  await firstPhone();
  const db = await newPhone();
  const found = await settleCloud(db);
  expect(asCopy(found).opened).toBeNull();
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(1);
  expect(await whoUploads()).toBe('otro');
});

it('con el código vuelve todo, queda como el de este celular y ya está guardado', async () => {
  const { code } = await firstPhone();
  const db = await newPhone();
  const { file } = asCopy(await settleCloud(db));
  expect(await openFound(db, file, '0'.repeat(20), es)).toBeNull();
  const read = await openFound(db, file, code, es);
  if (!read?.ok) throw new Error('no abrió');
  await takeCopy(db, read.backup, code, arrived);
  expect(await currentSummary(db)).toMatchObject({ sets: 3, sessions: 1 });
  expect(await weights(db)).toBe(1);
  expect(await getCloudCode(db)).toBe(code);
  expect(await getCloudState(db)).toMatchObject({ user: 'ana', failed: null, codeSaved: true });
  expect(await whoUploads()).toBe('este');
});

it('sin el código vuelve solo lo abierto, con un código nuevo por guardar', async () => {
  const { code } = await firstPhone();
  const db = await newPhone();
  const read = await openFound(db, asCopy(await settleCloud(db)).file, null, es);
  if (!read?.ok) throw new Error('no abrió');
  await takeCopy(db, read.backup, null, arrived);
  expect((await currentSummary(db)).sets).toBe(3);
  expect(await weights(db)).toBe(0);
  expect(await getCloudCode(db)).not.toBe(code);
  expect((await getCloudState(db)).codeSaved).toBe(false);
  expect(await loadNotices(db, TODAY, false)).toContainEqual({ group: 'datos', keys: ['nube:codigo'] });
});

it('si se va el internet al traerla, lo de este celular no se toca', async () => {
  const { code } = await firstPhone();
  const db = await newPhone(1);
  const read = await openFound(db, asCopy(await settleCloud(db)).file, code, es);
  if (!read?.ok) throw new Error('no abrió');
  cloud.s.online = false;
  await expect(takeCopy(db, read.backup, code, arrived)).rejects.toMatchObject({ why: 'internet' });
  expect((await currentSummary(db)).sets).toBe(1);
  expect((await getCloudState(db)).user).toBeNull();
});

it('el celular de antes avisa, y al volver a él reconoce la copia con su mismo código', async () => {
  const { db: old, code } = await firstPhone();
  const device = cloud.s.device;
  const db = await newPhone();
  const read = await openFound(db, asCopy(await settleCloud(db)).file, code, es);
  if (!read?.ok) throw new Error('no abrió');
  await takeCopy(db, read.backup, code, arrived);
  await drop('cloud_device');
  await old.runAsync(`DELETE FROM body_weight`);
  await runCloud(old);
  expect(device).not.toBe(cloud.s.device);
  expect((await getCloudState(old)).failed).toBe('otro-celular');
  await codeWasSaved(old);
  const notices = await loadNotices(old, TODAY, false);
  expect(notices.flatMap((n) => n.keys).some((k) => k.startsWith('nube:otro-celular:'))).toBe(true);
  expect(asCopy(await settleCloud(old)).opened).not.toBeNull();
});

it('una copia dañada se salta por la anterior, y la de una app más nueva se dice', async () => {
  const { db: first } = await firstPhone();
  await first.runAsync(`DELETE FROM body_weight`);
  await runCloud(first);
  expect(cloud.s.copies).toHaveLength(2);
  const db = await newPhone();
  cloud.s.copies[0].content = 'basura';
  expect(typeof (await settleCloud(db))).toBe('object');
  cloud.s.copies[1].content = '{}';
  expect(await settleCloud(db)).toBe('danada');
  cloud.s.copies[0].content = JSON.stringify({ format: 'fortka-nube', version: 99 });
  expect(await settleCloud(db)).toBe('nueva');
});

it.each([
  [{ user: null, failed: null, codeSaved: false }, null, null],
  [{ user: 'ana', failed: null, codeSaved: true }, 0, null],
  [{ user: 'ana', failed: null, codeSaved: false }, 0, 'codigo'],
  [{ user: 'ana', failed: 'internet', codeSaved: true }, 6, null],
  [{ user: 'ana', failed: 'internet', codeSaved: true }, 7, 'no-llega'],
  [{ user: 'ana', failed: 'servidor', codeSaved: true }, null, 'no-llega'],
  [{ user: 'ana', failed: 'grande', codeSaved: true }, 0, 'no-llega'],
  [{ user: 'ana', failed: 'sesion', codeSaved: false }, 0, 'sesion'],
  [{ user: 'ana', failed: 'otro-celular', codeSaved: false }, 0, 'otro-celular'],
] as const)('qué se avisa con %j y %s días: %s', (state, days, notice) => {
  expect(cloudNotice(state, days)).toBe(notice);
});
