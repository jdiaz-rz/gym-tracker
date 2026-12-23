import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

import {
  type OutingDraft,
  distanceText,
  draftOf,
  durationText,
  parseDuration,
  readOuting,
  speedText,
  totalsOf,
} from '../outings';
import { OUTING_SPORTS, type OutingSport, outingSport, parseSport } from '../sports';

const running = outingSport('running')!;
const ciclismo = outingSport('ciclismo')!;
const draft = (over: Partial<OutingDraft> = {}): OutingDraft => ({
  date: '2026-12-22',
  km: '5',
  hours: '',
  minutes: '27',
  seconds: '40',
  climb: '',
  ...over,
});

describe('deportes', () => {
  it('abre en Gym si no hay deporte guardado o ya no existe', () => {
    expect(parseSport(null)).toBe('gym');
    expect(parseSport('gym')).toBe('gym');
    expect(parseSport('ajedrez')).toBe('gym');
    expect(parseSport('ciclismo')).toBe('ciclismo');
  });

  it('cada deporte tiene su nombre en los dos idiomas', () => {
    for (const s of OUTING_SPORTS) {
      expect(es.sports.names[s.id]).toBeTruthy();
      expect(en.sports.names[s.id]).toBeTruthy();
    }
  });
});

describe('anotar una salida', () => {
  it('lee distancia con coma o punto y el tiempo en casillas', () => {
    expect(readOuting(draft({ km: '5,24' }), running)).toEqual({
      ok: true,
      values: { date: '2026-12-22', durationSec: 1660, distanceM: 5240, climbM: null },
    });
    expect(readOuting(draft({ km: '5.24' }), running)).toMatchObject({ values: { distanceM: 5240 } });
    expect(parseDuration('1', '', '')).toBe(3600);
    expect(parseDuration('', '75', '')).toBe(4500);
  });

  it('dice qué falta corregir', () => {
    expect(readOuting(draft({ km: '' }), running)).toEqual({ ok: false, problem: 'distancia' });
    expect(readOuting(draft({ km: '0' }), running)).toEqual({ ok: false, problem: 'distancia' });
    expect(readOuting(draft({ km: '0,0001' }), running)).toEqual({ ok: false, problem: 'distancia' });
    expect(readOuting(draft({ km: '5240' }), running)).toEqual({ ok: false, problem: 'distancia' });
    expect(readOuting(draft({ minutes: '', seconds: '' }), running)).toEqual({ ok: false, problem: 'tiempo' });
    expect(readOuting(draft({ minutes: 'x' }), running)).toEqual({ ok: false, problem: 'tiempo' });
    expect(readOuting(draft({ hours: '49' }), running)).toEqual({ ok: false, problem: 'tiempo' });
    expect(readOuting(draft({ climb: '1,5' }), ciclismo)).toEqual({ ok: false, problem: 'subida' });
  });

  it('la subida es opcional y solo se guarda donde se mide', () => {
    expect(readOuting(draft(), ciclismo)).toMatchObject({ values: { climbM: null } });
    expect(readOuting(draft({ climb: '320' }), ciclismo)).toMatchObject({ values: { climbM: 320 } });
    expect(readOuting(draft({ climb: '320' }), running)).toMatchObject({ values: { climbM: null } });
  });

  it('un deporte que solo mide tiempo no pide distancia', () => {
    const soloTiempo: OutingSport = { ...running, id: 'yoga', distance: false, speed: null };
    const r = readOuting(draft({ km: '' }), soloTiempo);
    expect(r).toMatchObject({ ok: true, values: { distanceM: null, durationSec: 1660 } });
    expect(speedText({ durationSec: 1660, distanceM: null }, soloTiempo, es)).toBeNull();
  });

  it('corregir sin tocar nada deja la salida igual', () => {
    for (const v of [
      { date: '2026-12-22', durationSec: 1660, distanceM: 5243, climbM: null },
      { date: '2026-12-22', durationSec: 3605, distanceM: 42195, climbM: 0 },
      { date: '2026-12-22', durationSec: 59, distanceM: 200, climbM: 12 },
    ]) {
      expect(readOuting(draftOf(v, es), ciclismo)).toEqual({ ok: true, values: v });
      expect(readOuting(draftOf(v, en), ciclismo)).toEqual({ ok: true, values: v });
    }
  });
});

describe('cómo se muestra', () => {
  it('ritmo para Running y velocidad para Ciclismo', () => {
    expect(speedText({ durationSec: 1660, distanceM: 5000 }, running, es)).toBe('5:32 min/km');
    expect(speedText({ durationSec: 3600, distanceM: 24300 }, ciclismo, es)).toBe('24,3 km/h');
    expect(speedText({ durationSec: 3600, distanceM: 24300 }, ciclismo, en)).toBe('24.3 km/h');
    // 5:59,8 por km es 6:00, no 5:60.
    expect(speedText({ durationSec: 3598, distanceM: 10000 }, running, es)).toBe('6:00 min/km');
  });

  it('tiempo, distancia y totales', () => {
    expect(durationText(65)).toBe('1:05');
    expect(durationText(3920)).toBe('1:05:20');
    expect(distanceText(5243, es)).toBe('5,24 km');
    expect(distanceText(10000, es)).toBe('10 km');
    expect(
      totalsOf([
        { durationSec: 60, distanceM: 200 },
        { durationSec: 30, distanceM: null },
      ]),
    ).toEqual({ count: 2, durationSec: 90, distanceM: 200 });
  });
});
