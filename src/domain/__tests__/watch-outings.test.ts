import type { WatchWorkout } from '../watch';
import { type LoggedOuting, outingOnWatch, sameOuting } from '../watch-outings';

const MIN = 60_000;
const at = (h: number, m = 0) => Date.UTC(2026, 11, 26, h, m);
const walk = (over: Partial<WatchWorkout> = {}): WatchWorkout => ({
  id: 'w',
  kind: 'caminata',
  startedAt: at(17),
  endedAt: at(17, 36),
  avgBpm: 104,
  maxBpm: 121,
  kcal: 160,
  distanceM: 3100,
  steps: 4212,
  hasRoute: true,
  ...over,
});
const logged = (over: Partial<LoggedOuting> = {}): LoggedOuting => ({
  id: 'o',
  sport: 'caminata',
  date: '2026-12-26',
  durationSec: 35 * 60,
  distanceM: 3050,
  recorded: true,
  savedAt: at(17, 37),
  ...over,
});

describe('la misma salida', () => {
  it('grabada con los dos: por la hora, aunque el reloj la llame de otra forma', () => {
    expect(sameOuting(walk(), '2026-12-26', [logged()])).toBe('o');
    expect(sameOuting(walk({ kind: 'running' }), '2026-12-26', [logged()])).toBe('o');
    expect(sameOuting(walk(), '2026-12-26', [logged({ savedAt: at(12) })])).toBeNull();
  });
  it('anotada a mano: el mismo día y deporte, y casi lo mismo', () => {
    const byHand = logged({ recorded: false, savedAt: at(22) });
    expect(sameOuting(walk(), '2026-12-26', [byHand])).toBe('o');
    expect(sameOuting(walk(), '2026-12-26', [{ ...byHand, distanceM: null }])).toBe('o');
    expect(sameOuting(walk(), '2026-12-26', [{ ...byHand, distanceM: 6000 }])).toBeNull();
    expect(sameOuting(walk(), '2026-12-26', [{ ...byHand, durationSec: 60 * 60 }])).toBeNull();
    expect(sameOuting(walk(), '2026-12-26', [{ ...byHand, sport: 'running' }])).toBeNull();
    expect(sameOuting(walk(), '2026-12-25', [byHand])).toBeNull();
  });
});

describe('lo que midió de una salida', () => {
  it('con los pasos por minuto', () => {
    expect(outingOnWatch([walk()])).toMatchObject({ avgBpm: 104, steps: 4212, cadence: 117, minutes: 36 });
    expect(outingOnWatch([])).toBeNull();
  });
  it('sin pasos, o con unos que no pueden ser, no dice cuántos por minuto', () => {
    expect(outingOnWatch([walk({ steps: null })])).toMatchObject({ steps: null, cadence: null });
    expect(outingOnWatch([walk({ steps: 90 })])).toMatchObject({ steps: 90, cadence: null });
  });
  it('en dos partes, las suma', () => {
    const second = walk({ id: 'x', startedAt: at(17, 40), endedAt: at(17, 40) + 12 * MIN, steps: 1400, kcal: 50 });
    expect(outingOnWatch([second, walk()])).toMatchObject({ startedAt: at(17), minutes: 48, steps: 5612, kcal: 210 });
  });
});
