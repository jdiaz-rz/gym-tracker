// Cuándo aparecen, cambian y se quitan las tarjetas del iPhone.
import type { SQLiteDatabase } from 'expo-sqlite';
import { AppState } from 'react-native';

import { FIGURES } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { outingSport } from '@/domain/sports';
import { todayCards } from '@/domain/widget';
import { es } from '@/i18n/es';
import { hideOutingCard, showOutingCard } from '@/ui/iphone/outing-card';
import { hideRest, showRest } from '@/ui/iphone/rest-card';
import { noteOuting, noteRest, sendToday } from '@/ui/iphone/today-widget';

const mockSteps: string[] = [];
jest.mock('@/ui/iphone/cards', () => {
  const kind = (name: string) => {
    let shown: object[] = [];
    return {
      getInstances: () => shown,
      start: (_: object, url: string) => {
        mockSteps.push(`${name} empieza en ${url}`);
        const card = {
          update: async () => void mockSteps.push(`${name} cambia`),
          end: async () => {
            mockSteps.push(`${name} se quita`);
            shown = shown.filter((c) => c !== card);
          },
        };
        shown = [...shown, card];
      },
    };
  };
  return {
    CARDS: {
      folder: 'file:///d/',
      rest: kind('descanso'),
      outing: kind('salida'),
      today: {
        updateTimeline: (e: { props: { said: string } }[]) =>
          mockSteps.push(`widget ${JSON.parse(e[0].props.said).small.label}`),
      },
    },
  };
});
jest.mock('../../../modules/widget-art', () => ({
  WidgetArt: { paint: async (_: string, arts: string) => void mockSteps.push(`pinta ${JSON.parse(arts).length > 0}`) },
}));
jest.mock('@/db/muscle-work', () => ({ loadMusclesOf: async () => ['pecho'] }));

const db = {} as SQLiteDatabase;
const settle = () => new Promise((r) => setImmediate(r));
const setApp = (state: string) => Object.defineProperty(AppState, 'currentState', { value: state, configurable: true });
const steps = () => mockSteps.splice(0);

const rest = (id: string, sec = 90): RestTimer => ({
  endsAt: Date.now() + sec * 1000,
  durationSec: sec,
  scheduledExerciseId: id,
  fromId: id,
  next: { id, exerciseName: 'Press de pecho', exerciseId: 'press', set: 2, of: 3 },
});

test('el descanso cambia en la misma tarjeta; con otro ejercicio es otra, porque lleva a otra parte', async () => {
  await showRest(db, rest('a'));
  expect(steps()).toEqual(['pinta true', 'descanso empieza en gym://sesion/a']);
  await showRest(db, rest('a', 105));
  expect(steps()).toEqual(['descanso cambia']);
  await showRest(db, rest('b'));
  expect(steps()).toEqual(['descanso se quita', 'descanso empieza en gym://sesion/b']);
  // Se salta mientras la otra se prepara: no queda ninguna.
  const late = showRest(db, rest('c'));
  await hideRest();
  await late;
  expect(steps()).toEqual(['descanso se quita']);
});

test('la salida no cambia más de una vez cada 5 segundos, salvo al pausar', async () => {
  const sport = { ...outingSport('running')!, id: 'running' as const };
  const going = { meters: 100, movingMs: 30_000, mps: 3, paused: false, target: null };
  showOutingCard(sport, going, null);
  showOutingCard(sport, { ...going, meters: 105 }, null);
  await settle();
  expect(steps()).toEqual(['pinta true', 'salida empieza en gym://grabar']);
  showOutingCard(sport, { ...going, paused: true }, Date.now());
  await settle();
  expect(steps()).toEqual(['salida cambia']);
  hideOutingCard();
  await settle();
  expect(steps()).toEqual(['salida se quita']);
});

test('el widget no se vuelve a escribir si dice lo mismo, y por fuera de la app cambia en cada parcial', async () => {
  const day = { date: '2026-12-28', kind: 'descanso' as const, trained: null };
  const list = [{ date: day.date, today: todayCards([day], [], FIGURES.hombre, es)[0] }];
  await sendToday(list, FIGURES.hombre);
  expect(steps()).toEqual(['pinta true', 'widget ']);
  await sendToday(list, FIGURES.hombre);
  expect(steps()).toEqual([]);

  noteRest(db, rest('a'));
  await settle();
  await sendToday(list, FIGURES.hombre);
  expect(steps().at(-1)).toBe(`widget ${es.widget.resting}`);
  noteRest(db, null);

  const outing = {
    sport: { ...outingSport('running')!, id: 'running' as const },
    at: Date.now(),
    movingMs: 1000,
    paused: false,
    splits: [] as number[],
    target: null,
  };
  setApp('active');
  noteOuting(outing);
  await settle();
  expect(steps()).toEqual([]);
  setApp('background');
  noteOuting({ ...outing, movingMs: 2000 });
  await settle();
  expect(steps()).toEqual([]);
  noteOuting({ ...outing, splits: [340_000] });
  await settle();
  expect(steps().at(-1)).toBe('widget Grabando');
});
