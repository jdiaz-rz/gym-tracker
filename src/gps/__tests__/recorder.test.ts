/// <reference types="node" />
import { openTestDatabase } from '@/db/testing/node-sqlite';

const mockDb = openTestDatabase();
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => mockDb,
  deleteDatabaseAsync: async () => undefined,
}));
let mockDeliver: (points: object[]) => Promise<void>;
jest.mock('expo-task-manager', () => ({
  defineTask: (_: string, run: (e: object) => Promise<void>) => {
    mockDeliver = (locations) => run({ data: { locations }, error: null });
  },
}));
jest.mock('expo-location', () => ({
  Accuracy: { BestForNavigation: 6 },
  ActivityType: { Fitness: 3 },
  requestForegroundPermissionsAsync: async () => ({ granted: true }),
  hasServicesEnabledAsync: async () => true,
  startLocationUpdatesAsync: async () => undefined,
  hasStartedLocationUpdatesAsync: async () => false,
}));
jest.mock('@/ui/rest-alerts', () => ({ prepareRestAlerts: async () => true }));
const mockHeard: string[] = [];
let mockLive: object;
jest.mock('../../../modules/rest-alarm', () => ({
  RestAlarm: {
    announce: (_: string, a: { title: string }) => mockHeard.push(`aviso ${a.title}`),
    buzz: (p: number[]) => mockHeard.push(p.length > 2 ? 'vibra al seguir' : 'vibra al pausar'),
    say: async (text: string) => !!mockHeard.push(text),
    outing: (live: string) => void (mockLive = JSON.parse(live)),
  },
}));

// Después de los reemplazos de arriba.
const { startRecording, measureRecording, endRecording, pauseRecording, skipLeg, checkLeg } =
  jest.requireActual<typeof import('../recorder')>('../recorder');
const { loadRecording } = jest.requireActual<typeof import('../recording-store')>('../recording-store');

const T0 = 1_790_000_000_000;
/** Corre a 3 m/s, con un semáforo entre los segundos 400 y 460. */
const fixes = (seconds: number) => {
  let m = 0;
  return Array.from({ length: seconds }, (_, i) => {
    const speed = i + 1 > 400 && i + 1 <= 460 ? 0 : 3;
    m += speed;
    return {
      timestamp: T0 + (i + 1) * 1000,
      coords: {
        latitude: 4.65 + m / 111_194.93,
        longitude: -74.05,
        accuracy: 4,
        altitude: null,
        altitudeAccuracy: null,
        speed,
      },
    };
  });
};
const send = async (points: object[], size: number) => {
  for (let i = 0; i < points.length; i += size) await mockDeliver(points.slice(i, i + size));
};

beforeEach(() => {
  jest.useFakeTimers({ now: T0, doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  mockHeard.length = 0;
});
afterEach(async () => {
  await endRecording();
  jest.useRealTimers();
});

const on = {
  alerts: true,
  autoPause: true,
  voice: true,
  target: { distanceM: 2000, durationSec: null },
  targetAlert: true,
  intervals: null,
} as const;

it.each([1, 5, 45])('se pausa y sigue sola, y lo dice, con los puntos de a %d', async (size) => {
  await startRecording('running', on);
  await send(fixes(760), size);
  jest.setSystemTime(T0 + 760_000);
  const done = (await measureRecording())!;
  expect(Math.abs(done.durationSec - 700)).toBeLessThanOrEqual(3);
  expect(Math.abs(done.distanceM - 2100)).toBeLessThan(15);
  expect((await loadRecording())!.rec.pauses).toHaveLength(1);
  const kilometers = mockHeard.filter((h) => /kilómetro|Completaste/i.test(h));
  expect(kilometers).toEqual([
    expect.stringMatching(/^aviso Kilómetro 1 en 5:3\d$/),
    expect.stringMatching(/^1 kilómetro\. Tiempo: 5 minutos y 3\d segundos\.$/),
    'aviso Completaste los 2 km de hoy',
    expect.stringMatching(
      /^2 kilómetros\. Tiempo: 11 minutos y \d+ segundos\. Este kilómetro: 5 minutos y 3\d segundos\.$/,
    ),
    'Completaste lo de hoy: 2 kilómetros.',
  ]);
  expect(mockHeard.filter((h) => !kilometers.includes(h))).toEqual(
    size < 45 ? ['vibra al pausar', 'En pausa.', 'vibra al seguir', 'Seguimos.'] : expect.anything(),
  );
});

it('apagada no pausa ni habla, y la pausa a mano no se quita al moverse', async () => {
  await startRecording('running', { ...on, autoPause: false, voice: false, target: null });
  await send(fixes(500), 1);
  expect((await loadRecording())!.rec.pauses).toEqual([]);
  expect(mockHeard).toEqual([expect.stringMatching(/^aviso Kilómetro 1 en 5:3\d$/)]);
  await endRecording();

  await startRecording('running', on);
  jest.setSystemTime(T0 + 100_000);
  await send(fixes(100), 1);
  expect(mockLive).toMatchObject({ amount: expect.stringMatching(/^0,(29|30) km$/), running: true });
  await pauseRecording();
  expect(mockLive).toMatchObject({ running: false });
  await send(fixes(300).slice(100), 1);
  expect((await loadRecording())!.rec.pauses).toEqual([{ from: T0 + 100_000, to: null }]);
});

it.each([1, 5])(
  'con intervalos avisa en cada cambio y guarda dónde terminó cada tramo, de a %d puntos',
  async (size) => {
    const plan = {
      warm: { distanceM: null, durationSec: 60 },
      fast: { distanceM: 400, durationSec: null },
      easy: { distanceM: null, durationSec: 30 },
      reps: 2,
      cool: null,
    } as const;
    await startRecording('running', { ...on, alerts: false, autoPause: false, target: null, intervals: plan });
    await send(fixes(100), size);
    expect(mockLive).toMatchObject({ body: expect.stringMatching(/^Rápido 1 de 2, faltan 2[78]\d m$/) });
    await send(fixes(400).slice(100), size);
    expect(mockHeard).toEqual([
      'aviso Rápido 1 de 2',
      'Rápido 1 de 2: 400 metros.',
      'aviso Suave',
      'Suave: 30 segundos.',
      'aviso Rápido 2 de 2',
      'Rápido 2 de 2: 400 metros.',
      expect.stringMatching(/^1 kilómetro\. Tiempo: 5 minutos/),
      'aviso Suave',
      'Suave: 30 segundos.',
      'aviso Intervalos completos',
      'Terminaste los intervalos.',
    ]);
    const ends = (await loadRecording())!.ends;
    expect(ends).toHaveLength(5);
    // 400 m a 3 m/s son 133 s.
    expect(Math.abs(ends[1].ms - ends[0].ms - 133_333)).toBeLessThan(2500);
    expect((await measureRecording())!.intervals!.ends).toEqual(ends);
  },
);

it('un tramo se puede saltar, y por tiempo cambia aunque no lleguen puntos', async () => {
  const minute = { distanceM: null, durationSec: 60 } as const;
  const plan = { warm: minute, fast: minute, easy: minute, reps: 1, cool: null };
  await startRecording('running', { ...on, voice: false, target: null, intervals: plan });
  jest.setSystemTime(T0 + 10_000);
  await checkLeg();
  expect(mockHeard).toEqual([]);
  await skipLeg();
  expect(mockHeard).toEqual(['aviso Rápido 1 de 1']);
  jest.setSystemTime(T0 + 71_000);
  await checkLeg();
  expect(mockHeard).toEqual(['aviso Rápido 1 de 1', 'aviso Suave']);
  expect((await loadRecording())!.ends.map((e) => e.ms)).toEqual([10_000, 70_000]);
  await pauseRecording();
  await skipLeg();
  expect((await loadRecording())!.ends).toHaveLength(2);
});
