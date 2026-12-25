import { JOINTS } from '../body-parts';
import { jointSpots, partAt } from '../body-spots';
import { SEXES } from '../profile';

describe('puntos de las articulaciones', () => {
  it('de frente, la derecha de la persona queda a la izquierda del dibujo', () => {
    expect(jointSpots('rodilla', 'derecha', 'hombre')).toEqual([{ back: false, x: 77, y: 309 }]);
    expect(jointSpots('rodilla', 'izquierda', 'hombre')).toEqual([{ back: false, x: 123, y: 309 }]);
  });
  it('sin lado o con los dos, marca los dos', () => {
    expect(jointSpots('codo', null, 'hombre')).toHaveLength(2);
    expect(jointSpots('codo', 'ambas', 'hombre')).toHaveLength(2);
  });
  it('las del centro tienen un solo punto y los músculos ninguno', () => {
    expect(jointSpots('espalda_baja', null, 'hombre')).toHaveLength(1);
    expect(jointSpots('pecho', 'derecha', 'hombre')).toEqual([]);
  });
});

describe('parte que hay donde cayó el dedo', () => {
  it.each(SEXES)('tocar el punto de cada articulación la elige, con su lado (%s)', (sex) => {
    for (const joint of JOINTS)
      for (const side of ['derecha', 'izquierda'] as const)
        for (const spot of jointSpots(joint, side, sex)) {
          const hit = partAt(spot, sex);
          expect(hit?.part).toBe(joint);
          if (hit?.side) expect(hit.side).toBe(side);
        }
  });
  it('en el cuerpo de mujer los puntos caen en su dibujo, no en el del hombre', () => {
    expect(partAt({ back: false, x: 85, y: 100 }, 'mujer')?.part).toBe('pecho');
    expect(partAt({ back: false, x: 78, y: 250 }, 'mujer')?.part).toBe('cuadriceps');
    expect(partAt({ back: false, x: 41, y: 135 }, 'hombre')?.part).toBe('biceps');
    expect(partAt({ back: false, x: 41, y: 135 }, 'mujer')).toBeNull();
  });
  it('de espalda, el lado se lee al revés que de frente', () => {
    expect(partAt({ back: false, x: 77, y: 309 }, 'hombre')?.side).toBe('derecha');
    expect(partAt({ back: true, x: 77, y: 309 }, 'hombre')?.side).toBe('izquierda');
  });
  it('en medio de un músculo elige el músculo', () => {
    expect(partAt({ back: false, x: 85, y: 105 }, 'hombre')?.part).toBe('pecho');
    expect(partAt({ back: false, x: 80, y: 265 }, 'hombre')?.part).toBe('cuadriceps');
  });
  it('fuera del cuerpo no elige nada', () => {
    expect(partAt({ back: false, x: 28, y: 400 }, 'hombre')).toBeNull();
  });
});
