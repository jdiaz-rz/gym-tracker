import { es } from '@/i18n/es';

import type { Muscle } from '../anatomy';
import { FLAT_BACK, FLAT_FRONT, FLAT_VIEW } from '../body-2d';
import { TONES } from '../image-scenes';
import {
  bodyColorOn,
  bodyPart,
  type GymLook,
  gymImageLayout,
  gymImageText,
  heightOf,
  readGymLook,
  statsOf,
  tonesOf,
  withBack,
} from '../gym-image';
import { type GymImageData, type GymItem, pickItems } from '../gym-image-pick';
import type { RankNews } from '../summary';

const item = (id: string, weightKg: number, reps = 8, more: Partial<GymItem> = {}): GymItem => ({
  id,
  name: id,
  unit: 'kg',
  assisted: false,
  timed: false,
  primary: 'pecho',
  secondary: [],
  sets: 2,
  kg: weightKg * reps * 2,
  best: { weightKg, reps },
  top: { weightKg, reps },
  ...more,
});
const many = Array.from({ length: 12 }, (_, i) => item(`Ejercicio ${i + 1}`, 60 + i));
const rank = { muscle: 'dorsal', kind: 'subio', rank: 'oro' } as RankNews;
const day = (items: GymItem[] = many, ranks: RankNews[] = []): GymImageData => ({
  kind: 'dia',
  date: '2026-12-26',
  name: 'Pecho / Espalda',
  minutes: 72,
  items,
  records: items.slice(0, 4).map((i) => ({ id: i.id, set: i.best! })),
  ranks,
});
const month = (items: GymItem[] = many): GymImageData => ({
  kind: 'mes',
  year: 2026,
  month: 12,
  days: 22,
  minutes: 1500,
  items,
  records: [],
});
const look = readGymLook(null);
const max: GymLook = { ...look, weight: 'maximo' };
const list: GymLook = { ...look, stats: { ...look.stats, list: true } };
const textOf = (data: GymImageData, l: GymLook, out: string[] = []) =>
  gymImageText(data, pickItems(data, new Set(out)), l, es);
const three = [item('press-banca.barra', 100, 1), item('sentadilla.barra', 120, 3), item('peso-muerto.barra', 140, 2)];

describe('el fondo', () => {
  it('cambia la letra para que se lea, menos la que se escogió', () => {
    expect(withBack(look, { tone: 'blanco' })).toMatchObject({ tone: 'blanco', textColor: '#0A0A0A' });
    expect(withBack(withBack(look, { tone: 'blanco' }), { back: 'transparente' }).textColor).toBe('#FFFFFF');
    expect(withBack(withBack(look, { back: 'rayos', tone: 'blanco' }), { back: 'angulos', tone: 'negro' })).toEqual(
      look,
    );
    expect(withBack({ ...look, textColor: '#00AA00' }, { tone: 'blanco' }).textColor).toBe('#00AA00');
    expect(withBack({ ...look, tint: 'azul' }, { back: 'discos' }).tint).toBe('azul');
  });
  it('los músculos no llevan un color liso escogido, tampoco uno guardado de antes', () => {
    expect(readGymLook('{"bodyColor":"#00AA00"}')).toEqual(look);
    expect(TONES.map((tone) => bodyColorOn({ back: 'discos', tone }))).toEqual(['#E03131', '#E03131', '#A31E1E']);
    expect(bodyColorOn({ back: 'transparente', tone: 'blanco' })).toBe('#E03131');
  });
  it('el tono del cuerpo se queda al cambiar de fondo', () => {
    expect(look.figure).toBeNull();
    expect(withBack(readGymLook('{"figure":"blanco"}'), { tone: 'gris' }).figure).toBe('blanco');
    expect(readGymLook('{"figure":"rosado"}').figure).toBeNull();
  });
  it('lo guardado cuando eran colores lisos pasa a una textura', () => {
    expect(readGymLook('{"back":"transparente"}')).toMatchObject({ back: 'transparente', body: true });
    expect(readGymLook('{"back":"rojo"}')).toEqual(look);
    expect(readGymLook('{"back":"claro","textColor":"#0A0A0A"}')).toEqual(withBack(look, { tone: 'blanco' }));
    expect(readGymLook('{"back":"rayos","tone":"gris"}')).toMatchObject({ back: 'rayos', tone: 'gris' });
    expect(readGymLook('{"back":"turquesa","tone":"rosado"}')).toEqual(look);
    // El nivel solo sale si se pidió.
    expect(look.level).toBe(false);
    expect(readGymLook('{"level":true}').level).toBe(true);
  });
});

describe('con kilos movidos', () => {
  it('un entreno: fecha, día, hasta tres récords y los datos', () => {
    const text = textOf(day(), look);
    expect(text.title).toBe('Pecho/Espalda');
    expect(text.kicker).toMatch(/^Sábado/);
    expect(text.linesTitle).toBe('Récords');
    expect(text.lines).toHaveLength(3);
    expect(text.lines[0]).toEqual({ name: 'Ejercicio 1', value: '60 kg × 8' });
    expect(text.stats.map((s) => s.value)).toEqual(['24', '1 h 12 min', expect.stringMatching(/^12.576 kg$/)]);
  });
  it('sin la fecha o sin el nombre del día el cuerpo gana ese espacio, y los datos no se mueven', () => {
    const all = gymImageLayout('historia', textOf(day(), look));
    const bare = textOf(day(), { ...look, date: false, name: false });
    expect([bare.kicker, bare.title, bare.big]).toEqual([null, null, null]);
    const at = gymImageLayout('historia', bare);
    expect(at.body.height).toBeGreaterThan(all.body.height + 40);
    expect(at.body.y + at.body.height).toBeLessThan(at.linesTitleY - at.linesTitle);
    expect(at.stats).toEqual(all.stats);
    const undated = gymImageLayout('historia', textOf(day(), { ...look, date: false }));
    expect(undated.titleY).toBe(all.titleY);
    expect(undated.body.height).toBeGreaterThan(all.body.height);
    // La de un mes siempre dice qué mes es.
    expect(textOf(month(), { ...look, date: false, name: false }).kicker).toBe('Diciembre 2026');
    expect(readGymLook('{"date":false}')).toEqual({ ...look, date: false });
  });
  it('sin los pesos salen los ejercicios y cuántas series, y los récords solo con su nombre', () => {
    const bare = textOf(day([item('Remo', 60), item('Curl', 12, 10, { sets: 1 })]), { ...list, loads: false });
    expect(bare.linesTitle).toBe('Ejercicios');
    expect(bare.lines).toEqual([
      { name: 'Remo', value: '2 series' },
      { name: 'Curl', value: '1 serie' },
    ]);
    const records = textOf(day(), { ...look, loads: false });
    expect(records.linesTitle).toBe('Récords');
    expect(records.lines[0]).toEqual({ name: 'Ejercicio 1', value: '' });
    // Con «Peso máximo» los pesos son lo que se muestra.
    expect(textOf(day(), { ...max, loads: false })).toEqual(textOf(day(), max));
    expect(readGymLook('{"loads":false}').loads).toBe(false);
  });
  it('cada total se quita por aparte', () => {
    const text = textOf(day(), { ...look, stats: { ...look.stats, time: false } });
    expect(text.stats.map((s) => s.label)).toEqual(['Series', 'Kilos movidos']);
  });
  it('un mes: los días en grande y las horas sin minutos', () => {
    const text = textOf(month(), look);
    expect(text.big).toEqual({ amount: '22', unit: 'días entrenados' });
    expect(text.stats[1].value).toBe('25 h');
    expect(text.lines).toEqual([]);
    expect(text.linesTitle).toBeNull();
  });
  it('la mejor serie de cada uno reemplaza a los récords, con tope, y no cabe en la cuadrada', () => {
    const text = textOf(day(), list);
    expect(text.lines).toHaveLength(10);
    expect(text.lines[9]).toEqual({ name: 'y 3 más', value: '' });
    expect(textOf(day(), { ...list, shape: 'cuadrada' }).linesTitle).toBe('Récords');
  });
  it('lo que se quita no sale, y solo se ofrece lo que hay', () => {
    const none = { ...look, stats: { ...look.stats, records: false, kg: false } };
    expect(textOf(day(), none).lines).toEqual([]);
    expect(textOf(day(), none).stats).toHaveLength(2);
    const offered = (data: GymImageData, l = look) => statsOf(data, pickItems(data, new Set()), l);
    expect(offered(month())).toEqual(['sets', 'time', 'kg', 'list']);
    expect(offered({ ...day(), minutes: 0 })).toEqual(['sets', 'kg', 'records', 'list']);
    expect(offered(day(), max)).toEqual(['sets', 'time', 'tops', 'sum']);
  });
});

describe('con peso máximo', () => {
  it('del más pesado al menos y con su suma, sin kilos movidos', () => {
    const data = day([item('Press', 70), item('Inclinado', 40), item('Remo', 90)]);
    const text = textOf(data, max);
    expect(text.linesTitle).toBe('Peso máximo');
    expect(text.lines.map((l) => l.value)).toEqual(['90 kg × 8', '70 kg × 8', '40 kg × 8']);
    expect(text.stats.at(-1)).toEqual({ label: 'Suma de 3 máximos', value: '200 kg' });
    expect(text.stats.map((s) => s.label)).not.toContain('Kilos movidos');
  });
  it('en la cuadrada caben tres y dice cuántos faltan, pero la suma los cuenta todos', () => {
    const text = textOf(day(), { ...max, shape: 'cuadrada' });
    expect(text.lines).toHaveLength(4);
    expect(text.lines[3].name).toBe('y 9 más');
    expect(text.stats.at(-1)!.label).toBe('Suma de 12 máximos');
  });
  it('la asistida no entra, y sin lastre sale con sus repeticiones pero no suma', () => {
    const data = day([item('Press', 70), item('Asistida', 25, 10, { assisted: true }), item('Dominadas', 0, 9)]);
    const text = textOf(data, max);
    expect(text.lines.map((l) => [l.name, l.value])).toEqual([
      ['Press', '70 kg × 8'],
      ['Dominadas', '9 reps'],
    ]);
    expect(text.stats.map((s) => s.label)).toEqual(['Series', 'Tiempo']);
  });
  it('el total de powerlifting sale solo con los tres, y no con otros equipos', () => {
    expect(textOf(day(three), max).lines.at(-1)).toEqual({
      name: 'Total de powerlifting',
      value: '360 kg',
      strong: true,
    });
    // La suma sería la misma cifra: sale solo si se quita el total.
    expect(textOf(day(three), max).stats).toHaveLength(2);
    expect(textOf(day(three), { ...max, stats: { ...max.stats, total: false } }).stats.at(-1)!.value).toBe('360 kg');
    expect(textOf(day(three), look).lines.some((l) => l.strong)).toBe(false);
    expect(pickItems(day(three), new Set(['sentadilla.barra'])).total).toBeNull();
    expect(pickItems(day([...three.slice(0, 2), item('peso-muerto-rumano.barra', 90)]), new Set()).total).toBeNull();
    // Con las dos formas de peso muerto, vale la más pesada.
    expect(pickItems(day([...three, item('peso-muerto-sumo.barra', 150)]), new Set()).total).toBe(370);
  });
  it('en libras solo si todos están en libras', () => {
    const lb = { unit: 'lb' as const };
    const kg100 = 45.359237;
    const both = day([item('A', kg100, 5, lb), item('B', kg100 * 2, 5, lb)]);
    expect(textOf(both, max).stats.at(-1)!.value).toBe('300 lb');
    expect(textOf(day([item('A', 45, 5, lb), item('B', 55)]), max).stats.at(-1)!.value).toBe('100 kg');
  });
});

describe('los ejercicios que se quitan', () => {
  const data = day(
    [item('Press', 70), item('Remo', 90, 8, { primary: 'dorsal' }), item('Jalón', 60, 8, { primary: 'dorsal' })],
    [rank],
  );
  it('se llevan sus series, kilos, récord, rango y músculo, pero no el tiempo', () => {
    const all = pickItems(data, new Set());
    expect(all).toMatchObject({ sets: 6, kg: 3520, muscles: ['pecho', 'dorsal'], rank });
    const some = pickItems(data, new Set(['Remo', 'Jalón']));
    expect(some).toMatchObject({ sets: 2, kg: 1120, muscles: ['pecho'], rank: null, sum: null });
    expect(some.records.map((r) => r.item.id)).toEqual(['Press']);
    expect(textOf(data, look, ['Remo', 'Jalón']).stats[1].value).toBe('1 h 12 min');
  });
  it('el rango sigue si queda otro ejercicio de ese músculo', () => {
    expect(pickItems(data, new Set(['Remo'])).rank).toBe(rank);
  });
  it('sin ninguno no falla', () => {
    for (const d of [data, month()]) {
      const text = textOf(
        d,
        max,
        d.items.map((i) => i.id),
      );
      expect(text.lines).toEqual([]);
      expect(gymImageLayout('historia', text).body.height).toBeGreaterThan(100);
    }
  });
  it('en el mes se encienden los tres músculos más trabajados de los marcados', () => {
    const items = [
      item('A', 50, 8, { sets: 9 }),
      item('B', 50, 8, { primary: 'dorsal', sets: 8 }),
      item('C', 50, 8, { primary: 'biceps', sets: 7 }),
      item('D', 50, 8, { primary: 'cuadriceps', sets: 6 }),
    ];
    expect(pickItems(month(items), new Set()).muscles).toEqual(['pecho', 'dorsal', 'biceps']);
    expect(pickItems(month(items), new Set(['A'])).muscles).toEqual(['dorsal', 'biceps', 'cuadriceps']);
  });
});

describe('cómo se acomoda', () => {
  it('nada se sale ni se monta, tampoco con todo prendido', () => {
    const heavy = [...three, ...many].map((i) => ({ ...i, sets: 40, kg: 90000 }));
    for (const shape of ['historia', 'cuadrada'] as const)
      for (const base of [list, max])
        for (const data of [day(heavy, [rank]), month(heavy)]) {
          const text = textOf(data, { ...base, shape }, []);
          const at = gymImageLayout(shape, text);
          expect(at.body.height).toBeGreaterThan(85);
          expect(at.kickerY).toBeGreaterThan(at.body.y + at.body.height);
          expect(at.titleY).toBeGreaterThan(at.kickerY);
          const ys = at.lines.map((l) => l.y);
          expect([...ys].sort((a, b) => a - b)).toEqual(ys);
          expect(at.stats.labelY).toBeGreaterThan(ys.at(-1) ?? 0);
          const { starts, value, label } = at.stats;
          text.stats.forEach((s, i) => {
            const end = starts[i] + Math.max(s.value.length * value * 0.6, s.label.length * label * 0.55);
            expect(end).toBeLessThanOrEqual((starts[i + 1] ?? at.right + 5.01) - 5);
          });
        }
  });
  it('un nombre muy largo se corta', () => {
    const long = day([item('Extensión de tríceps por encima de la cabeza con cuerda', 32.5, 12)]);
    const [line] = gymImageLayout('historia', textOf(long, look)).lines;
    expect(line.name).toMatch(/…$/);
    expect(line.value).toBe('32,5 kg × 12');
  });
});

it('lo guardado y dañado vuelve a lo de fábrica', () => {
  expect(readGymLook('{mal')).toEqual(look);
  expect(readGymLook('{"textColor":"rojo","weight":"otro","stats":{"list":true,"sets":3}}')).toEqual(list);
  expect(readGymLook('{"weight":"maximo"}')).toEqual(max);
});

it('el degradado va del músculo trabajado más alto al más bajo', () => {
  const both = [FLAT_FRONT, FLAT_BACK];
  const [chest, legs, all] = [['pecho'], ['cuadriceps'], ['pecho', 'cuadriceps']].map((m) =>
    heightOf(both, m as Muscle[]),
  );
  expect(chest.from).toBeGreaterThan(FLAT_VIEW.y);
  expect(chest.to).toBeLessThan(legs.to);
  expect(all).toEqual({ from: chest.from, to: legs.to });
  expect(heightOf(both, [])).toEqual({ from: 0, to: 1 });
  expect(readGymLook('{"tint":"azul"}').tint).toBe('azul');
  expect(readGymLook('{"tint":"fucsia"}').tint).toBeNull();
});

it('la mitad del cuerpo y los tonos', () => {
  expect(bodyPart(['pecho', 'biceps'])).toBe('arriba');
  expect(bodyPart(['cuadriceps'])).toBe('abajo');
  expect(bodyPart(['pecho', 'cuadriceps'])).toBe('todo');
  expect(tonesOf('#000000')).toEqual({ base: '#000000', light: '#2E2E2E', shade: '#000000' });
});
