import { es } from '@/i18n/es';

import { changeText, isAdult, parseCm, photoDate, photoDays } from '../body-log';

describe('medidas y fotos del cuerpo', () => {
  it('lee centímetros y ataja lo que no puede ser', () => {
    expect(['82,55', '82.5', '5', '300', 'abc', ''].map(parseCm)).toEqual([82.6, 82.5, null, null, null, null]);
  });
  it('dice cuánto cambió', () => {
    expect([changeText(90, 87.5, es), changeText(35, 36, es), changeText(35, 35.04, es)]).toEqual([
      'Bajó 2,5 cm',
      'Subió 1 cm',
      'Igual que la primera vez',
    ]);
  });
  it('es solo para mayores de edad, contando el día exacto', () => {
    expect(isAdult('2008-06-10', '2026-06-10')).toBe(true);
    expect(isAdult('2008-06-10', '2026-06-09')).toBe(false);
    expect(isAdult(null, '2026-06-10')).toBe(false);
  });
  it('una foto de la galería toma la fecha de la cámara', () => {
    const today = '2026-12-28';
    expect(photoDate('2026:05:03 10:20:30', today)).toBe('2026-05-03');
    for (const bad of [undefined, null, 5, '', '0000:00:00 00:00:00', '2027:01:01 00:00:00', '2026:13:40 00:00:00'])
      expect(photoDate(bad, today)).toBe(today);
  });
  it('junta las fotos por fecha, la más nueva primero y en orden de posición', () => {
    const p = (id: string, date: string, pose: 'frente' | 'espalda') => ({ id, date, pose });
    expect(
      photoDays([p('a', '2026-01-01', 'espalda'), p('b', '2026-02-01', 'frente'), p('c', '2026-01-01', 'frente')]),
    ).toEqual([
      { date: '2026-02-01', photos: [p('b', '2026-02-01', 'frente')] },
      { date: '2026-01-01', photos: [p('c', '2026-01-01', 'frente'), p('a', '2026-01-01', 'espalda')] },
    ]);
  });
});
