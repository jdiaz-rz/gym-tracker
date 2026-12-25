import { frameOf, hideEnds, placeIn } from '../map-frame';
import { FIRST_LOOK, IMAGE_COLORS, changeBack, imageText, mixColor, readLook, splitColor } from '../outing-image';
import type { PathPoint } from '../outing-path';

const pad = { top: 40, right: 30, bottom: 100, left: 30 };
const places = [
  { lat: 10.01, lon: 20.0 },
  { lat: 10.0, lon: 20.004 },
  { lat: 10.004, lon: 20.002 },
];
const drawn = (list: typeof places, w = 360, h = 640) => {
  const frame = frameOf(list, w, h, pad)!;
  return { frame, points: placeIn(frame, [{ fast: false, points: list }])[0].points };
};

describe('el cuadro del mapa', () => {
  it('llena lo que queda libre y va en la mitad de eso', () => {
    const { points } = drawn(places);
    const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
    expect(Math.min(...ys)).toBeCloseTo(40, 1);
    expect(Math.max(...ys)).toBeCloseTo(540, 1);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(180, 1);
  });

  it('mide como los mapas: con acercamiento 0, el mundo entero son 512 puntos', () => {
    const frame = { lat: 0, lon: 0, zoom: 0, width: 512, height: 512 };
    const at = placeIn(frame, [
      {
        fast: false,
        points: [
          { lat: 85.0511287798, lon: -180 },
          { lat: 0, lon: 90 },
        ],
      },
    ])[0].points;
    expect(at[0][0]).toBeCloseTo(0, 4);
    expect(at[0][1]).toBeCloseTo(0, 4);
    expect(at[1][0]).toBeCloseTo(384, 4);
    expect(at[1][1]).toBeCloseTo(256, 4);
  });

  it('un recorrido diminuto, o un solo punto, no se agranda sin límite', () => {
    expect(drawn([places[0]]).frame.zoom).toBeCloseTo(17, 6);
    expect(drawn([places[0]]).points[0][0]).toBeCloseTo(180, 4);
    expect(frameOf([], 360, 640, pad)).toBeNull();
    expect(frameOf(places, 0, 640, pad)).toBeNull();
  });
});

describe('ocultar las puntas', () => {
  const span = (from: number, to: number): PathPoint[] =>
    Array.from({ length: (to - from) / 10 + 1 }, (_, i) => ({ sec: i, m: from + i * 10, lat: i, lon: 0 }));

  it('quita 200 metros de cada lado, aunque haya pausas', () => {
    const path = hideEnds([span(0, 150), span(150, 700), span(700, 1000)]);
    expect(path.length).toBe(2);
    expect(path[0][0].m).toBe(200);
    expect(path.at(-1)!.at(-1)!.m).toBe(800);
  });

  it('si es muy corto no queda nada, en vez de mostrar una punta', () => {
    expect(hideEnds([span(0, 400)])).toEqual([]);
    expect(hideEnds([])).toEqual([]);
  });
});

describe('cómo se ve la imagen', () => {
  it('recuerda lo elegido y no se rompe con algo dañado', () => {
    const look = { ...FIRST_LOOK, back: 'transparente' as const, lineColor: '#12AB34', shape: 'cuadrada' as const };
    expect(readLook(JSON.stringify(look))).toEqual(look);
    for (const bad of [null, '', '{', 'null', '[1]', '{"lineColor":"rojo","back":"x","stats":null}'])
      expect(readLook(bad)).toEqual(FIRST_LOOK);
    expect(readLook('{"stats":{"km":false}}').stats).toEqual({ km: false, speed: true, time: true, climb: true });
  });

  it('los datos no se montan ni se salen, ni con los más largos', () => {
    const values = ['12:45 min/km', '1:52:08', '1240 m'];
    for (const shape of ['historia', 'cuadrada'] as const) {
      const at = imageText(shape, '142,20 km', values);
      const room = 360 - at.side;
      at.starts.forEach((x, i) => {
        expect(x + values[i].length * at.value * 0.6).toBeLessThanOrEqual((at.starts[i + 1] ?? room) + 0.01);
      });
      expect(at.side + '142,20'.length * at.big * 0.6 + at.unit).toBeLessThanOrEqual(room);
      expect(at.bigY).toBeLessThan(at.labelY - at.label);
      expect(at.labelY).toBeLessThan(at.valueY - at.value * 0.8);
    }
  });

  it('sin datos, el recorrido tiene más sitio', () => {
    const full = imageText('historia', '5,47 km', ['5:22 min/km', '29:21']);
    expect(imageText('historia', null, ['29:21']).top).toBeGreaterThan(full.top);
    expect(imageText('historia', null, []).starts).toEqual([]);
  });

  it('los colores van y vuelven por las barras', () => {
    expect(mixColor(0, 0)).toBe('#000000');
    expect(mixColor(0.3, 1)).toBe('#FFFFFF');
    for (const tone of [0, 0.2, 0.45, 0.7, 0.95]) {
      const back = splitColor(mixColor(tone, 0.6));
      expect(back.tone).toBeCloseTo(tone, 1);
      expect(back.light).toBeCloseTo(0.6, 1);
    }
    for (const c of IMAGE_COLORS) expect(splitColor(c.hex).light).toBeLessThanOrEqual(1);
  });
});

describe('el mapa claro en la imagen', () => {
  const dark = { ...FIRST_LOOK, back: 'mapa' as const };

  it('el blanco y el negro se cambian entre sí para que se lean, y los demás colores se quedan', () => {
    const light = changeBack(dark, { lightMap: true });
    expect(light).toMatchObject({ lightMap: true, textColor: '#111111', lineColor: '#E03131' });
    expect(changeBack(light, { lightMap: false })).toEqual(dark);
    // En negro la letra negra no se vería; al volver al mapa, sigue siendo el claro.
    const black = changeBack(light, { back: 'negro' });
    expect(black.textColor).toBe('#FFFFFF');
    expect(changeBack(black, { back: 'mapa' })).toEqual(light);
  });
  it('sin pasar de oscuro a claro no toca los colores', () => {
    expect(changeBack({ ...dark, textColor: '#111111' }, { back: 'transparente' }).textColor).toBe('#111111');
  });
});
