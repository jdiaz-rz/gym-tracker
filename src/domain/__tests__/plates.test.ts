import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

import {
  DEFAULT_SETUP,
  PLATES,
  barOf,
  loadingText,
  parseSetup,
  platesFor,
  setKindBar,
  setOwnBar,
  goalPlates,
} from '../plates';

const kg = (load: number, bar = 20, plates = PLATES.kg) => platesFor(load, bar, plates);
const text = (load: number, bar = 20, plates = PLATES.kg) => loadingText(kg(load, bar, plates), bar, 'kg', es);

describe('discos por lado', () => {
  it('reparte la carga entre los dos lados con los menos discos posibles', () => {
    expect(text(60)).toBe('20 por lado');
    expect(text(80)).toBe('25 + 5 por lado');
    expect(text(62.5)).toBe('20 + 1,25 por lado');
    expect(text(180)).toBe('3 × 25 + 5 por lado');
  });

  it('usa solo los discos que hay', () => {
    expect(text(80, 20, [20, 10, 5])).toBe('20 + 10 por lado');
    // Empezar por el más grande no llegaría: 25 deja 5 y no hay disco de 5.
    expect(text(80, 20, [25, 15])).toBe('2 × 15 por lado');
  });

  it('suma siempre la carga completa', () => {
    for (let load = 20; load <= 300; load += 2.5) {
      const l = kg(load);
      const side = l.kind === 'exacto' ? l.plates.reduce((a, b) => a + b, 0) : 0;
      expect(20 + 2 * side).toBe(load);
    }
  });

  it('dice cuándo es solo la barra o menos que la barra', () => {
    expect(text(20)).toBe('Solo la barra');
    expect(text(15)).toBe('Menos que la barra (20 kg)');
  });

  it('si no da exacto propone las cargas más cercanas', () => {
    expect(text(61)).toBe('No da exacto con tus discos: 60 o 62,5 kg');
    expect(text(62.5, 20, [20, 10])).toBe('No da exacto con tus discos: 60 o 80 kg');
    expect(text(60, 20, [])).toBe('No da exacto con tus discos: 20 kg');
  });

  it('sirve en libras y en inglés', () => {
    expect(loadingText(platesFor(225, 45, PLATES.lb), 45, 'lb', en)).toBe('2 × 45 per side');
    expect(loadingText(platesFor(140, 45, PLATES.lb), 45, 'lb', en)).toBe('45 + 2.5 per side');
  });

  it('con barra de 0 reparte todo en discos', () => {
    expect(text(40, 0)).toBe('20 por lado');
  });
});

describe('la barra de cada variante', () => {
  const banca = { id: 'a.barra', equipment: 'barra', unit: 'kg' } as const;
  const ez = { id: 'b.barra-ez', equipment: 'barra_ez', unit: 'kg' } as const;

  it('la recta es de 20 kg o 45 lb; la EZ y la Smith se preguntan', () => {
    expect(barOf(DEFAULT_SETUP, banca)).toBe(20);
    expect(barOf(DEFAULT_SETUP, { ...banca, unit: 'lb' })).toBe(45);
    expect(barOf(DEFAULT_SETUP, ez)).toBe('preguntar');
    expect(barOf(DEFAULT_SETUP, { ...ez, equipment: 'smith' })).toBe('preguntar');
  });

  it('no aplica en máquinas ni en la barra en esquina, que se carga de un solo lado', () => {
    expect(barOf(DEFAULT_SETUP, { ...banca, equipment: 'maquina' })).toBeNull();
    expect(barOf(DEFAULT_SETUP, { ...banca, id: 'x.landmine' })).toBeNull();
  });

  it('se cambia para todas las del tipo o solo en una, y se puede ocultar', () => {
    const otherEz = { ...ez, id: 'c.barra-ez' };
    const all = setKindBar(DEFAULT_SETUP, ez, 8);
    expect([barOf(all, ez), barOf(all, otherEz), barOf(all, banca)]).toEqual([8, 8, 20]);
    const one = setOwnBar(all, ez, 10);
    expect([barOf(one, ez), barOf(one, otherEz)]).toEqual([10, 8]);
    expect(barOf(setOwnBar(one, ez, 'oculto'), ez)).toBe('oculto');
    // Guardarla para todas quita la propia.
    expect(barOf(setKindBar(one, ez, 7), ez)).toBe(7);
  });

  it('la propia pasa a la unidad de la variante', () => {
    const one = setOwnBar(DEFAULT_SETUP, { ...banca, unit: 'lb' }, 45);
    expect(barOf(one, { ...banca, unit: 'lb' })).toBe(45);
    expect(barOf(one, banca)).toBe(20.41);
  });

  it('lo guardado se lee igual, y lo dañado vuelve a lo normal', () => {
    const saved = setOwnBar(setKindBar(DEFAULT_SETUP, ez, 8), banca, 15);
    expect(parseSetup(JSON.stringify(saved))).toEqual(saved);
    expect(parseSetup('{roto')).toEqual(DEFAULT_SETUP);
    expect(parseSetup('{"bars":{"kg":{"barra":"x"}},"plates":{"kg":[20,7]},"own":{"a":-1}}')).toEqual({
      ...DEFAULT_SETUP,
      plates: { ...PLATES, kg: [20] },
    });
  });
});

describe('discos de una meta', () => {
  const kg = [25, 20, 15, 10, 5, 2.5, 1.25];

  it('separa los que ya se levantan de los que faltan', () => {
    expect(goalPlates(82.5, 100, 20, kg)).toEqual({ now: [25, 5, 1.25], missing: [5, 2.5, 1.25] });
    expect(goalPlates(100, 100, 20, kg)).toEqual({ now: [25, 15], missing: [] });
    // Sin haber levantado ni la barra, faltan los de la meta completa.
    expect(goalPlates(0, 40, 20, kg)).toEqual({ now: [], missing: [10] });
  });

  it('lo que no se arma exacto usa lo más cercano por debajo, y lo que no cabe no se dibuja', () => {
    expect(goalPlates(81, 101, 20, kg)?.now).toEqual([25, 5]);
    expect(goalPlates(10, 20, 20, kg)).toBeNull();
    expect(goalPlates(300, 400, 20, kg)).toBeNull();
  });
});
