// Lo que en iPhone va por otro camino: los avisos de una salida, la carpeta de las fotos del cuerpo y sus textos.
import { AppState } from 'react-native';

import { NEW_LIVE } from '@/domain/live-track';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

const mockSteps: string[] = [];
jest.mock('@/i18n/device', () => ({ IPHONE: true, ACCOUNTS: false }));
jest.mock('@/ui/iphone-notice', () => ({
  noticeNow: (title: string) => mockSteps.push(`aviso ${title}`),
  clearNotice: () => mockSteps.push('quitar aviso'),
}));
jest.mock('@/ui/vibrate', () => ({ vibrate: () => mockSteps.push('vibra') }));
let mockMarks = true;
jest.mock('../../../modules/no-backup', () => ({
  NoBackup: {
    exclude: async (folder: string) => {
      if (!mockMarks) throw new Error('no se pudo');
      mockSteps.push(`marca ${folder}`);
    },
  },
}));
jest.mock('../../../modules/voice', () => ({
  Voice: {
    say: async (text: string, language: string, wait: number) => {
      mockSteps.push(`dice ${text} (${language}, espera ${wait})`);
      return true;
    },
  },
}));
jest.mock('expo-crypto', () => ({}));
jest.mock('expo-sqlite', () => ({
  defaultDatabaseDirectory: '/Documents/SQLite',
  openDatabaseAsync: async (name: string, _: object, folder: string) => {
    mockSteps.push(`abre ${folder}/${name}`);
    return { execAsync: async () => undefined, getAllAsync: async () => [] };
  },
}));

const { announcePause, announceTarget, hideOuting, CAN_SPEAK } =
  jest.requireActual<typeof import('@/gps/recorder-alerts')>('@/gps/recorder-alerts');

const setApp = (state: string) => Object.defineProperty(AppState, 'currentState', { value: state, configurable: true });
const paused = {
  rec: { sport: 'running', startedAt: 0, pauses: [{ from: 1, to: null }] },
  live: NEW_LIVE,
  voice: true,
} as unknown as Parameters<typeof announcePause>[0];

beforeEach(() => {
  mockSteps.length = 0;
  mockMarks = true;
});

test('con la app abierta vibra; con la pantalla apagada manda un aviso, y al terminar lo quita', () => {
  setApp('active');
  announceTarget({ by: 'km', value: 5 } as never, 1800);
  announcePause(paused);
  expect(mockSteps).toEqual(['vibra', 'vibra', `dice ${es.record.voice.paused} (es, espera 0)`]);
  mockSteps.length = 0;
  setApp('background');
  announcePause(paused);
  hideOuting();
  // La voz espera a que termine de sonar el aviso.
  expect(mockSteps).toEqual([
    `aviso ${es.record.voice.paused}`,
    `dice ${es.record.voice.paused} (es, espera 1)`,
    'quitar aviso',
  ]);
  expect(CAN_SPEAK).toBe(true);
});

test('las fotos del cuerpo se abren en una carpeta que ya quedó por fuera de iCloud', async () => {
  const { listPhotos } = jest.requireActual<typeof import('@/db/body-photos')>('@/db/body-photos');
  await listPhotos();
  expect(mockSteps).toEqual(['marca /Documents/SQLite/private', 'abre /Documents/SQLite/private/body-photos.db']);
});

test('si la carpeta no se puede marcar, las fotos no se abren', async () => {
  mockMarks = false;
  jest.resetModules();
  const { listPhotos } = jest.requireActual<typeof import('@/db/body-photos')>('@/db/body-photos');
  await expect(listPhotos()).rejects.toThrow('no se pudo');
  expect(mockSteps).toEqual([]);
});

/** Los del reloj y la página de widgets no salen en iPhone, ni lo de guardar en Descargas. */
const HIDDEN =
  /^watch\b|^settings\.alerts\.(screenOn|widget|widgetHint)$|^backup\.(firstTime|folders)|^privacy\.refused\.copyDownloads/;
const HIDDEN_STEP = /^routeFile\.steps\.direct/;
function texts(value: unknown, path: string): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) => texts(v, path ? `${path}.${k}` : k));
}

test.each([
  ['español', es],
  ['inglés', en],
])('en %s ningún texto de iPhone habla de Android, Google ni Samsung', (_, dict) => {
  const wrong = texts(dict, '').filter(
    ([path, text]) =>
      !HIDDEN.test(path) &&
      !HIDDEN_STEP.test(path) &&
      /android|google|samsung|descargas|downloads|\b(en|a|de) Drive\b|\(Drive\b|\b(to|in|the) Drive\b/i.test(text),
  );
  expect(wrong).toEqual([]);
});
