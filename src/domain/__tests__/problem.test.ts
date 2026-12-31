import { problemMessage } from '@/domain/problem';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

const phone = { version: '1.0.0', built: '2026-12-31 15:20', model: 'marca X1', system: 'Sistema 16', language: 'es' };

test('lleva lo escrito, el celular y el último error, y nada más', () => {
  const error = { why: 'database is locked', at: '2026-12-31 15:22', where: 'ejercicio/[id]' };
  expect(problemMessage('  Guardé y no quedó. ', phone, error, es)).toBe(
    [
      'Problema en Fortka',
      '',
      'Guardé y no quedó.',
      '',
      'Versión: 1.0.0, armada el 2026-12-31 15:20',
      'Celular: marca X1',
      'Sistema: Sistema 16',
      'Idioma: es',
      '',
      'Último error: 2026-12-31 15:22, en ejercicio/[id]',
      'database is locked',
    ].join('\n'),
  );
});

test('sin texto, sin error y sin saber el celular no quedan huecos', () => {
  const bare = { version: null, built: null, model: null, system: null, language: 'en' };
  expect(problemMessage('', bare, null, en)).toBe('Problem in Fortka\n\nVersion: ?\nLanguage: en');
});

test('un error enorme se corta', () => {
  const text = problemMessage('x', phone, { why: 'a'.repeat(9000), at: '2026-12-31 15:22', where: '' }, es);
  expect(text).toContain('Último error: 2026-12-31 15:22\naaa');
  expect(text.length).toBeLessThan(700);
  expect(text.endsWith('…')).toBe(true);
});
