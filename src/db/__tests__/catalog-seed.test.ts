import { isMuscle } from '@/domain/anatomy';
import { EQUIPMENT, groupByZone, matchesSearch } from '@/domain/catalog';

import { CATALOG_SEED } from '../catalog-seed';

describe('catálogo inicial', () => {
  it('ids de ejercicios y variantes únicos', () => {
    const exIds = CATALOG_SEED.map((e) => e.id);
    expect(new Set(exIds).size).toBe(exIds.length);
    const vIds = CATALOG_SEED.flatMap((e) => e.variants.map((v) => v.id));
    expect(new Set(vIds).size).toBe(vIds.length);
  });

  it('cada ejercicio tiene al menos una variante, músculos y equipo válidos', () => {
    for (const e of CATALOG_SEED) {
      expect(e.variants.length).toBeGreaterThan(0);
      expect(isMuscle(e.primaryMuscle)).toBe(true);
      for (const m of e.secondaryMuscles) expect(isMuscle(m)).toBe(true);
      for (const v of e.variants) expect(v.equipment in EQUIPMENT).toBe(true);
    }
  });

  it('trae todos los ejercicios de la rutina Arnold Split', () => {
    const rutina = [
      'press banca',
      'press sentado',
      'press inclinado',
      'peck deck',
      'remo t',
      'jalon',
      'remo v',
      'pull over',
      'maquina lumbar',
      'fondos',
      'patada de burro',
      'extension de triceps',
      'extension sobre la cabeza',
      'press militar',
      'laterales',
      'curl martillo',
      'predicador',
      'isquios sentado',
      'hack',
      'hip thrust',
      'rumano',
      'extension de cuadriceps',
      'abductor',
      'adductor',
      'curl para abdomen',
    ];
    for (const nombre of rutina) {
      expect(CATALOG_SEED.some((e) => matchesSearch(e, nombre))).toBe(true);
    }
  });

  it('la búsqueda ignora tildes y mayúsculas', () => {
    const jalon = CATALOG_SEED.find((e) => e.id === 'jalon-pecho')!;
    expect(matchesSearch(jalon, 'JALON pecho')).toBe(true);
    expect(matchesSearch(jalon, 'sentadilla')).toBe(false);
  });

  it('se agrupa en zonas con el pecho primero', () => {
    const groups = groupByZone(CATALOG_SEED);
    expect(groups[0].zone).toBe('pecho');
    expect(groups.reduce((n, g) => n + g.items.length, 0)).toBe(CATALOG_SEED.length);
  });
});
