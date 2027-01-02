import { mailLink, problemMessage, wholeMessage } from '@/domain/problem';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

const phone = { version: '1.0.0', model: 'marca X1', system: 'Sistema 16' };

test('lleva lo escrito, el celular y el último error, y nada más', () => {
  const error = { why: 'database is locked', at: '2026-12-31 15:22', where: 'ejercicio/[id]' };
  expect(wholeMessage(problemMessage('guardar', '  Guardé y no quedó. ', phone, error, es))).toBe(
    [
      'Problema en Fortka',
      '',
      'No guardó. Guardé y no quedó.',
      '',
      'Versión 1.0.0, marca X1, Sistema 16',
      'Último error: 2026-12-31 15:22, en ejercicio/[id]',
      'database is locked',
    ].join('\n'),
  );
});

test('«Otra cosa» no dice nada: va solo lo escrito', () => {
  expect(problemMessage('otra', 'Algo raro.', phone, null, es).text).toBe('Algo raro.');
  expect(problemMessage('cerro', '', phone, null, es).text).toBe('Se cerró.');
});

test('sin texto, sin error y sin saber el celular no quedan huecos', () => {
  const bare = { version: null, model: null, system: null };
  expect(wholeMessage(problemMessage(null, '', bare, null, en))).toBe('Problem in Fortka\n\nVersion ?');
});

test('el correo lleva el asunto aparte y todo lo demás, aunque tenga signos raros', () => {
  const error = { why: 'x = 1 & y', at: '2026-12-31 15:22', where: '' };
  const link = mailLink('a@b.co', problemMessage('ver', '¿100 % & más?\nSí #1', phone, error, es));
  expect(link.startsWith('mailto:a@b.co?subject=')).toBe(true);
  const { searchParams } = new URL(link);
  expect([...searchParams.keys()]).toEqual(['subject', 'body']);
  expect(searchParams.get('subject')).toBe('Problema en Fortka');
  expect(searchParams.get('body')!.split('\r\n')).toEqual([
    'Se ve mal. ¿100 % & más?',
    'Sí #1',
    '',
    'Versión 1.0.0, marca X1, Sistema 16',
    'Último error: 2026-12-31 15:22',
    'x = 1 & y',
  ]);
});

test('un error enorme se corta', () => {
  const error = { why: 'a'.repeat(9000), at: '2026-12-31 15:22', where: '' };
  const { facts } = problemMessage(null, 'x', phone, error, es);
  expect(facts).toContain('Último error: 2026-12-31 15:22\naaa');
  expect(facts.length).toBeLessThan(600);
  expect(facts.endsWith('…')).toBe(true);
});
