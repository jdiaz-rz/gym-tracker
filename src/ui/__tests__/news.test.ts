// Cada novedad de «Qué hay de nuevo» tiene su icono.
import { es } from '@/i18n/es';
import { NEWS_LOOK } from '@/ui/news';

jest.mock('expo-sqlite', () => ({}));

test('hay un icono por cada texto', () => {
  const count = (list: object) => Object.entries(list).map(([version, all]) => [version, (all as unknown[]).length]);
  expect(count(NEWS_LOOK)).toEqual(count(es.news.changes));
});
