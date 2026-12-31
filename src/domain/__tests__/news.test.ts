import { newsSince } from '@/domain/news';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

const ALL = ['1.0.1', '1.0.2', '1.0.10', '1.1.0'];

test('cuenta lo que pasó desde la última vez, lo más nuevo primero', () => {
  expect(newsSince(ALL, '1.0.10', '1.0.1')).toEqual(['1.0.10', '1.0.2']);
  expect(newsSince(ALL, '1.1.0', '1.0.10')).toEqual(['1.1.0']);
  expect(newsSince(ALL, '1.1.0', '1.1.0')).toEqual([]);
});

test('quien viene de antes de que existiera la lista la ve completa, sin lo que aún no tiene', () => {
  expect(newsSince(ALL, '1.0.2', null)).toEqual(['1.0.2', '1.0.1']);
  expect(newsSince(ALL, '1.0.0', null)).toEqual([]);
});

test('los dos idiomas cuentan lo mismo de cada versión', () => {
  const count = (changes: Record<string, unknown[]>) => Object.entries(changes).map(([v, list]) => [v, list.length]);
  expect(count(en.news.changes)).toEqual(count(es.news.changes));
});
