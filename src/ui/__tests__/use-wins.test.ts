import { es } from '@/i18n/es';

import { RankUpCard, RecordCard } from '../record-card';
import { useWins } from '../use-wins';

// Lo guardado en la hoja, sin dibujarla: cada estado se queda en su puesto entre una llamada y otra.
const mockState: unknown[] = [];
let mockAt = 0;
let mockRank: string | null = null;
const mockSaved: object[] = [];
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: (first: unknown) => {
    const i = mockAt++;
    if (!(i in mockState)) mockState[i] = first;
    return [mockState[i], (v: unknown) => void (mockState[i] = v)];
  },
}));
jest.mock('react/compiler-runtime', () => ({
  c: (n: number) => new Array(n).fill(Symbol.for('react.memo_cache_sentinel')),
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => ({}) }));
jest.mock('@/i18n', () => ({ useT: () => jest.requireActual('@/i18n/es').es }));
jest.mock('@/db/session', () => ({ addSet: async (_: object, s: object) => `serie ${mockSaved.push(s)}` }));
jest.mock('@/db/set-draft', () => ({ settleDraft: async () => undefined }));
jest.mock('@/db/ranks', () => ({
  withRankUp: async (_: object, __: string, ___: string, run: () => Promise<void>) => {
    await run();
    return mockRank;
  },
}));

const on = {
  exercise: { id: 'press', name: 'Press de banca', primaryMuscle: 'pecho' },
  variant: { id: 'press.barra', unit: 'kg', equipment: 'barra', timed: false },
  today: [],
  earlier: [{ id: 'a', date: '2026-12-20', weightKg: 60, reps: 8 }],
  rule: { kind: 'carga' },
  date: '2026-12-29',
  bodyKg: null,
  scope: 'total',
} as unknown as Parameters<ReturnType<typeof useWins>['cards']>[0];

const wins = (arrived = {}) => {
  mockAt = 0;
  // eslint-disable-next-line react-hooks/rules-of-hooks -- aquí no hay pantalla: los estados los lleva la prueba
  return useWins(arrived);
};
const save = (weightKg: number) =>
  wins().save({ weightKg, reps: 8, rir: null }, 'nueva', 'dia.1', { date: on.date } as never, on);
/** Las tarjetas que se ven, con lo que dicen. */
const shown = (arrived = {}, of = on) =>
  [wins(arrived).cards(of).props.children].flat().flatMap((c) => (c ? [{ card: c.type, ...c.props }] : []));

beforeEach(() => {
  mockState.length = 0;
  mockSaved.length = 0;
  mockRank = null;
});

it('un récord se avisa aquí y pasa al otro de la biserie con el nombre del ejercicio', async () => {
  const { setId, won } = await save(70);
  expect(setId).toBe('serie 1');
  expect(mockSaved).toEqual([expect.objectContaining({ exerciseId: 'press', variantId: 'press.barra', weightKg: 70 })]);
  const what = es.session.sheet.recordStrength;
  expect(shown()).toEqual([{ card: RecordCard, note: expect.objectContaining({ what }) }]);
  expect(JSON.parse(won.logro!).what).toBe(`Press de banca, ${what.toLowerCase()}`);

  mockState.length = 0;
  expect(shown(won)).toEqual([{ card: RecordCard, note: JSON.parse(won.logro!) }]);
});

it('sin mejorar no avisa, y quita lo que venía del otro ejercicio solo si aquí hubo récord', async () => {
  const { won } = await save(50);
  expect(won).toEqual({ logro: undefined, subio: undefined });
  expect(shown()).toEqual([]);
  const logro = JSON.stringify({ what: 'Remo, récord', now: '80 kg', before: '75 kg' });
  expect(shown({ logro })).toHaveLength(1);
  await save(70);
  expect(shown({ logro })[0].note.what).toBe(es.session.sheet.recordStrength);
  // Al cambiar de máquina, el récord de la otra ya no se muestra.
  expect(shown({ logro }, { ...on, variant: { ...on.variant, id: 'press.smith' } })).toEqual([]);
});

it('un rango nuevo se avisa y pasa al otro ejercicio', async () => {
  mockRank = 'oro';
  const { won } = await save(50);
  expect(won.subio).toBe('pecho.oro');
  const card = { card: RankUpCard, muscle: 'pecho', rank: 'oro' };
  expect(shown()).toEqual([card]);
  mockState.length = 0;
  expect(shown(won)).toEqual([card]);
});
