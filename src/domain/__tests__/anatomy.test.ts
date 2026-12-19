import { MUSCLES, ZONES, isMuscle, zoneOf } from '../anatomy';

describe('músculos y zonas', () => {
  it('cada músculo pertenece a una zona válida', () => {
    for (const m of MUSCLES) expect(ZONES).toContain(zoneOf(m));
  });

  it('cada zona tiene al menos un músculo', () => {
    for (const z of ZONES) expect(MUSCLES.some((m) => zoneOf(m) === z)).toBe(true);
  });

  it('reconoce nombres de músculo', () => {
    expect(isMuscle('triceps')).toBe(true);
    expect(isMuscle('alas')).toBe(false);
  });
});
