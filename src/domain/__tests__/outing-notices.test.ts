import { es } from '@/i18n/es';

import { splitNotice, targetNotice } from '../outing-notices';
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
