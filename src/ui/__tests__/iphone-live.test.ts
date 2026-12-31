// Cuándo aparecen, cambian y se quitan las tarjetas del iPhone.
import type { SQLiteDatabase } from 'expo-sqlite';
import { AppState, Linking } from 'react-native';

import { FIGURES } from '@/domain/figures-2d';
import type { RestTimer } from '@/domain/rest';
import { outingSport } from '@/domain/sports';
import { todayCards } from '@/domain/widget';
import { outingCard } from '@/domain/widget-outing';
import { weekFace } from '@/domain/widget-week';
import { es } from '@/i18n/es';
import { hideOutingCard, showOutingCard } from '@/ui/iphone/outing-card';
import { hideRest, showRest } from '@/ui/iphone/rest-card';
import { onRestButton } from '@/ui/iphone/rest-buttons';
import { noteOuting, noteRest, sendWidgets } from '@/ui/iphone/widgets';

const mockSteps: string[] = [];
let mockPress: (target: string) => void = () => undefined;
jest.mock('@/ui/iphone/cards', () => {
  const kind = (name: string) => {
    let shown: object[] = [];
    return {
      getInstances: () => shown,
      start: (_: object, url: string) => {
        mockSteps.push(`${name} empieza en ${url}`);
        const card = {
          update: async (p: { ended?: boolean }) =>
            void mockSteps.push(`${name} cambia${p.ended ? ' a terminado' : ''}`),
          end: async () => {
            mockSteps.push(`${name} se quita`);
            shown = shown.filter((c) => c !== card);
          },
        };
        shown = [...shown, card];
      },
    };
  };
  /** Lo primero que dice. */
  const widget = (name: string) => ({
    updateTimeline: (e: { props: { said: string } }[]) =>
      mockSteps.push(`widget ${name}: ${/"say":"([^"]*)"/.exec(e[0].props.said)?.[1]}`),
  });
  return {
    CARDS: {
      folder: 'file:///d/',
      rest: kind('descanso'),
      outing: kind('salida'),
      hasButtons: true,
      onButton: (listener: (target: string) => void) => {
        mockPress = listener;
        return { remove: () => undefined };
      },
      widgets: { today: widget('hoy'), week: widget('semana'), outing: widget('salida') },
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

test('un botón que llega cuando el descanso ya se acabó deja la tarjeta en rojo, y no pone otra', async () => {
  await showRest(db, rest('d'));
  steps();
  await showRest(db, rest('d', -1));
  expect(steps()).toEqual(['descanso cambia a terminado']);
  await hideRest();
  steps();
  await showRest(db, rest('d', -1));
  expect(steps()).toEqual([]);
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
  const sport = { ...outingSport('running')!, id: 'running' as const };
  const list = [
    {
      date: day.date,
      today: todayCards([day], [], { byDate: {}, gym: null }, FIGURES.hombre, es)[0],
      week: weekFace(day.date, {}, null, [], es),
      outing: outingCard([{ sport, planned: [], done: [], last: null, route: null }], day.date, es),
    },
  ];
  setApp('active');
  await sendWidgets(list, FIGURES.hombre);
  expect(steps()).toEqual([
    'pinta true',
    'widget hoy: Día de\\ndescanso',
    'widget semana: Esta semana',
    'widget salida: ¿Sales\\nhoy?',
  ]);
  await sendWidgets(list, FIGURES.hombre);
  expect(steps()).toEqual([]);

  noteRest(db, rest('a'));
  await settle();
  await sendWidgets(list, FIGURES.hombre);
  expect(steps()).toEqual(['pinta true', `widget hoy: ${es.widget.turnIn}`]);
  // Desde la pantalla bloqueada también cambia; al volver a entrar ya no hace falta.
  setApp('background');
  noteRest(db, rest('a', 105));
  await settle();
  expect(steps()).toEqual([`widget hoy: ${es.widget.turnIn}`]);
  noteRest(db, null);
  await settle();
  expect(steps()).toEqual(['widget hoy: Día de\\ndescanso']);

  const outing = {
    sport,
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
  expect(steps().slice(1)).toEqual(['widget hoy: Grabando', 'widget salida: Grabando']);
});

test('los botones del descanso llegan desde la tarjeta y desde el enlace del widget', () => {
  let open: (e: { url: string }) => void = () => undefined;
  jest.spyOn(Linking, 'addEventListener').mockImplementation(((_: string, listener: typeof open) => {
    open = listener;
    return { remove: () => undefined };
  }) as never);
  const heard: string[] = [];
  onRestButton((does) => heard.push(does));
  mockPress('15');
  open({ url: 'gym://sesion/a?descanso=-15' });
  open({ url: 'gym://sesion/a?descanso=saltar' });
  open({ url: 'gym://sesion/a' });
  expect(heard).toEqual(['15', '-15', 'saltar']);
});
