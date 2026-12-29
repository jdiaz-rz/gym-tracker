import { plainStyle } from '../map-style';
import { marksData, piecesData, routeLayers, tailData } from '../route-layers';

const a = { lat: 4.65, lon: -74.05 };
const b = { lat: 4.66, lon: -74.06 };
const colors = { line: '#FFF', fast: '#F00', gap: 'orange', ink: '#FFF', ground: '#000' };

describe('capas del recorrido', () => {
  it('los lugares van con la longitud primero, y un tramo de un solo punto no se dibuja', () => {
    const { features } = piecesData([
      { fast: true, points: [a, b] },
      { fast: false, points: [b] },
    ]);
    expect(features).toHaveLength(1);
    expect(features[0].properties).toEqual({ fast: true, gap: false });
    expect(features[0].geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [-74.05, 4.65],
        [-74.06, 4.66],
      ],
    });
    expect(tailData([a]).features).toEqual([]);
    expect(tailData([a, b]).features).toHaveLength(1);
  });

  it('solo marca lo que hay', () => {
    expect(marksData({ begin: a, here: b }).features.map((f) => f.properties!.mark)).toEqual(['begin', 'here']);
  });

  it('cada capa tiene su nombre y sale de los datos que se le pasan', () => {
    const layers = Object.values(routeLayers(colors)).flat();
    expect(new Set(layers.map((l) => l.id)).size).toBe(layers.length);
    for (const [name, list] of Object.entries(routeLayers(colors)))
      for (const layer of list) expect(layer.source).toBe(`fortka-${name}`);
  });

  it('sin las calles no le pide nada a nadie', () => {
    for (const light of [true, false]) expect(JSON.stringify(plainStyle(light))).not.toMatch(/http|glyphs|sprite/);
  });
});
