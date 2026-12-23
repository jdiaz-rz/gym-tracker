import { JOINTS } from '../body-parts';
import { jointSpots, partAt } from '../body-spots';

describe('puntos de las articulaciones', () => {
  it('de frente, la derecha de la persona queda a la izquierda del dibujo', () => {
    expect(jointSpots('rodilla', 'derecha')).toEqual([{ back: false, x: 77, y: 309 }]);
    expect(jointSpots('rodilla', 'izquierda')).toEqual([{ back: false, x: 123, y: 309 }]);
  });
  it('sin lado o con los dos, marca los dos', () => {
    expect(jointSpots('codo', null)).toHaveLength(2);
    expect(jointSpots('codo', 'ambas')).toHaveLength(2);
  });
  it('las del centro tienen un solo punto y los músculos ninguno', () => {
    expect(jointSpots('espalda_baja', null)).toHaveLength(1);
    expect(jointSpots('pecho', 'derecha')).toEqual([]);
  });
});

describe('parte que hay donde cayó el dedo', () => {
  it('tocar el punto de cada articulación la elige, con su lado', () => {
    for (const joint of JOINTS)
      for (const side of ['derecha', 'izquierda'] as const)
        for (const spot of jointSpots(joint, side)) {
          const hit = partAt(spot);
          expect(hit?.part).toBe(joint);
          if (hit?.side) expect(hit.side).toBe(side);
        }
  });
  it('de espalda, el lado se lee al revés que de frente', () => {
    expect(partAt({ back: false, x: 77, y: 309 })?.side).toBe('derecha');
    expect(partAt({ back: true, x: 77, y: 309 })?.side).toBe('izquierda');
  });
  it('en medio de un músculo elige el músculo', () => {
    expect(partAt({ back: false, x: 85, y: 105 })?.part).toBe('pecho');
    expect(partAt({ back: false, x: 80, y: 265 })?.part).toBe('cuadriceps');
  });
  it('fuera del cuerpo no elige nada', () => {
    expect(partAt({ back: false, x: 28, y: 400 })).toBeNull();
  });
});
