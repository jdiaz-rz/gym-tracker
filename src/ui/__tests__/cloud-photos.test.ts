import { exportData } from '@/db/backup';
import { getCloudCode, getCloudState } from '@/db/cloud-code';
import { giveConsent } from '@/db/consent';
import { getMachineInfo, setMachinePhoto } from '@/db/machine';
import { migrate } from '@/db/migrations';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { es } from '@/i18n/es';

import { openFound, settleCloud, takeCopy } from '../cloud-enter';
import { drop } from '../cloud-keep';
import { signIn, signOut } from '../cloud-server';
import { runCloud, startUploading } from '../cloud-sync';
import { fakeCloud } from '../testing/fake-cloud';

jest.mock('expo-crypto', () => jest.requireActual('../testing/node-crypto'));
jest.mock('@/ui/cloud-keep', () => ({ ...jest.requireActual('../cloud-keep.web'), CAN_KEEP: true }));
jest.mock('../../../modules/google-sign-in', () => ({ GoogleSignIn: null }));

let cloud = fakeCloud();
const [BAR, SMITH] = ['press-banca.barra', 'press-banca.smith'];
const sent = () => cloud.s.asked.filter((x) => x === 'rpc/save_photo').length;

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  await giveConsent(db, 'nube', '2026-12-14T10:00:00.000Z');
  return db;
}
type Db = Awaited<ReturnType<typeof fresh>>;
const photo = async (db: Db, id: string) => (await getMachineInfo(db, id)).photo;

/** Un celular con dos fotos, ya en la nube. */
async function first() {
  const db = await fresh();
  await setMachinePhoto(db, BAR, 'FOTOUNO', '2026-12-14T10:00:00.000Z');
  await setMachinePhoto(db, SMITH, 'FOTODOS', '2026-12-14T10:00:00.000Z');
  await signIn('bueno');
  await startUploading(db);
  return { db, code: (await getCloudCode(db))! };
}

/** Otro celular recién instalado, con la copia abierta y por traer. */
async function second(code: string) {
  await signOut();
  await drop('cloud_device');
  await signIn('bueno');
  const db = await fresh();
  const found = await settleCloud(db);
  if (!found || typeof found === 'string') throw new Error('sin copia');
  const read = await openFound(db, found.file, code, es);
  if (!read?.ok) throw new Error('no abrió');
  return { db, bring: () => takeCopy(db, read.backup, code, async () => undefined) };
}

beforeEach(async () => {
  await signOut();
  await drop('cloud_device');
  cloud = fakeCloud();
  global.fetch = cloud.answer as never;
});

it('van aparte, cerradas y con un nombre que no dice nada, y cada una sube una sola vez', async () => {
  const { db } = await first();
  expect(sent()).toBe(2);
  const all = JSON.stringify([cloud.s.photos, cloud.s.copies]);
  for (const x of ['FOTOUNO', 'FOTODOS', btoa('FOTOUNO'), 'press-banca.smith']) {
    expect(JSON.stringify(cloud.s.photos)).not.toContain(x);
    if (x !== 'press-banca.smith') expect(all).not.toContain(x);
  }
  await db.runAsync(`INSERT INTO body_weight (date, weight_kg, created_at) VALUES ('2026-12-14', 70, '2026-12-14')`);
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(2);
  expect(sent()).toBe(2);
});

it('la que se cambia o se quita sale cuando ninguna copia la usa', async () => {
  const { db } = await first();
  for (const data of ['OTRA', null, 'FINAL']) {
    await setMachinePhoto(db, BAR, data, '2026-12-14T10:00:00.000Z');
    await runCloud(db);
  }
  expect(cloud.s.copies).toHaveLength(3);
  expect(sent()).toBe(4);
  expect(Object.keys(cloud.s.photos)).toHaveLength(3);
});

it('en otro celular vuelven, y este no las sube otra vez', async () => {
  const { code } = await first();
  const { db, bring } = await second(code);
  await bring();
  expect(await photo(db, BAR)).toContain('FOTOUNO');
  expect(await photo(db, SMITH)).toContain('FOTODOS');
  expect(sent()).toBe(2);
  expect(JSON.stringify(await exportData(db, '2026-12-21T10:00:00.000Z'))).not.toContain('nube:');
});

it.each([
  ['falta', (two: string) => void two],
  ['es otra', (two: string) => two],
])('sin internet al traerlas no cambia nada, y una que %s no impide traer lo demás', async (_, become) => {
  const { code } = await first();
  const { db, bring } = await second(code);
  cloud.s.online = false;
  await expect(bring()).rejects.toMatchObject({ why: 'internet' });
  expect(await photo(db, BAR)).toBeNull();
  cloud.s.online = true;
  const [one, two] = Object.keys(cloud.s.photos);
  const other = become(cloud.s.photos[two]);
  if (other) cloud.s.photos[one] = other;
  else delete cloud.s.photos[one];
  await bring();
  expect([await photo(db, BAR), await photo(db, SMITH)].filter(Boolean)).toHaveLength(1);
});

it('si se corta a mitad, la próxima vez solo sube las que faltaban', async () => {
  const { db } = await first();
  await setMachinePhoto(db, BAR, 'TRES', '2026-12-14T10:00:00.000Z');
  await setMachinePhoto(db, SMITH, 'CUATRO', '2026-12-14T10:00:00.000Z');
  const real = cloud.answer;
  let left = 1;
  global.fetch = ((url: string, init: never) => {
    if (url.includes('save_photo') && left-- <= 0) throw new TypeError('Network request failed');
    return real(url, init);
  }) as never;
  await runCloud(db);
  expect((await getCloudState(db)).failed).toBe('internet');
  expect(cloud.s.copies).toHaveLength(1);
  global.fetch = real as never;
  await runCloud(db);
  expect(cloud.s.copies).toHaveLength(2);
  expect(sent()).toBe(4);
});
