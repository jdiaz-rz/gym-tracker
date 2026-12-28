import { es } from '@/i18n/es';

import type { PlanAmount } from '../outing-plan';
import { outingNotice, splitNotice, targetNotice } from '../outing-notices';
import { outingSport } from '../sports';

const run = outingSport('running')!;
const bike = outingSport('ciclismo')!;

it('en un kilómetro no repite el número: lo compara con el anterior', () => {
  expect(splitNotice(run, [360_000, 713_000, 1_051_000], es)).toEqual({
    title: 'Kilómetro 3 en 5:38',
    body: '15 s más rápido que el anterior. Llevas 17:31.',
  });
  expect(splitNotice(run, [338_000, 700_000], es).body).toBe('24 s más lento que el anterior. Llevas 11:40.');
  expect(splitNotice(run, [338_000, 677_000], es).body).toBe('Igual que el anterior. Llevas 11:17.');
  expect(splitNotice(run, [300_000, 700_000], es).body).toBe('1:40 más lento que el anterior. Llevas 11:40.');
});

it('el primero no tiene con qué compararse', () => {
  expect(splitNotice(run, [338_000], es)).toEqual({ title: 'Kilómetro 1 en 5:38', body: 'La grabación sigue.' });
});

it('en bici dice los últimos 5 km y a qué velocidad', () => {
  expect(splitNotice(bike, [720_000, 1_470_000], es)).toEqual({
    title: '10 km: los últimos 5 en 12:30',
    body: 'A 24 km/h. Llevas 24:30.',
  });
});

it('al llegar a lo de hoy dice cuánto lleva, menos si la meta era un tiempo', () => {
  expect(targetNotice({ distanceM: 4000, durationSec: null }, 1326, es)).toEqual({
    title: 'Completaste los 4 km de hoy',
    body: 'Llevas 22:06. La grabación sigue.',
  });
  expect(targetNotice({ distanceM: null, durationSec: 1800 }, 1800, es).body).toBe('La grabación sigue.');
});

it('el aviso fijo dice cuánto lleva; el tiempo lo pone Android, menos en pausa', () => {
  const now = { meters: 3420, movingMs: 1_126_000, mps: 1000 / 324, paused: false, target: null };
  expect(outingNotice(run, now, es)).toEqual({
    channel: 'Tu salida en curso',
    label: 'Grabando',
    amount: '3,42 km',
    line: '5:24 min/km, llevas %s',
    movingMs: 1_126_000,
    running: true,
    body: '',
    part: undefined,
    widget: { icon: 'running', amount: '3,42', unit: 'km', goal: 'km', clock: '%s', pace: '5:24 min/km', left: '' },
  });
  expect(outingNotice(run, { ...now, mps: null }, es).line).toBe('Llevas %s');
  const paused = outingNotice(run, { ...now, paused: true, target: { distanceM: 4000, durationSec: null } }, es);
  expect(paused).toMatchObject({ label: 'En pausa', line: 'Llevas 18:46', running: false, body: 'Hoy toca: 4 km' });
  expect(paused.part).toBeCloseTo(0.855);
  expect(paused.widget).toMatchObject({ goal: 'km de 4', clock: '18:46', pace: '', left: 'Faltan 580 m' });
  const left = (target: PlanAmount) => outingNotice(run, { ...now, target }, es).widget.left;
  expect(left({ distanceM: 10000, durationSec: null })).toBe('Faltan 6,58 km');
  expect(left({ distanceM: 3000, durationSec: null })).toBe('Completada');
  expect(left({ distanceM: null, durationSec: 1800 })).toBe('Faltan 12 min');
});
