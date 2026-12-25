import { BUILDS, solve } from '../figure-3d/rig';
import { cross, length, scale, sub, unit } from '../figure-3d/space';
import { gripOf, machine3D, moved } from '../machine-3d';
import type { Vec3 } from '../machine-3d';

const grip = (id: string) => gripOf(id, machine3D(id)!.person!);

test.each([
  ['press-banca.barra', 'prono'],
  ['press-banca.mancuernas', 'prono'],
  ['press-pecho-sentado.maquina', 'prono'],
  ['press-militar.barra', 'prono'],
  ['dominadas.corporal', 'prono'],
  ['jalon-pecho.ancho', 'prono'],
  ['jalon-pecho.neutro', 'neutro'],
  ['remo-barra.barra', 'prono'],
  ['remo-sentado-polea.v', 'neutro'],
  ['peso-muerto.barra', 'prono'],
  ['curl-barra.barra', 'supino'],
  ['curl-barra.barra-ez', 'semisupino'],
  ['press-frances.barra-ez', 'semiprono'],
  ['curl-martillo.mancuernas', 'neutro'],
  ['curl-mancuernas.de-pie', 'neutro-supino'],
  ['fondos.corporal', 'neutro'],
])('%s se agarra en %s, con las dos manos', (id, name) => {
  expect(grip(id)).toEqual({ grip: name, oneHand: false });
});

test('a una mano cuenta la que trabaja, no la que se apoya', () => {
  expect(grip('remo-mancuerna.mancuerna')).toEqual({ grip: 'neutro', oneHand: true });
  expect(grip('curl-predicador.mancuerna')).toEqual({ grip: 'supino', oneHand: true });
});

test.each(['prensa.45', 'aductor.maquina', 'flexiones.corporal', 'curl-abdomen.suelo', 'sentadilla.goblet'])(
  '%s no nombra el agarre: las manos solo sostienen',
  (id) => expect(grip(id)).toBeNull(),
);

test.each([
  'face-pull.polea',
  'extension-triceps-polea.cuerda',
  'extension-sobre-cabeza.polea',
  'patada-burro-sobre-cabeza.polea',
  'curl-martillo.polea',
  'curl-abdomen.polea',
])('%s: la cuerda pasa por dentro de los dos puños durante todo el movimiento', (id) => {
  const { moving, person } = machine3D(id)!;
  const turned = ([x, y, z]: Vec3): Vec3 => {
    const [cos, sin] = [Math.cos(person!.turn ?? 0), Math.sin(person!.turn ?? 0)];
    return [x * cos + z * sin, y, z * cos - x * sin];
  };
  for (const k of [0, 0.25, 0.5, 0.75, 1]) {
    const ropes = moving.flatMap((group) =>
      group.pieces.flatMap((p) =>
        p.kind === 'tube' && p.part === 'agarre' ? [[moved(group, p.from, k), moved(group, p.to, k)]] : [],
      ),
    );
    for (const { at, along } of solve(person!.pose(k), BUILDS.hombre).grips) {
      const inside = ropes.some(([from, to]) => {
        const middle = scale([from[0] + to[0], from[1] + to[1], from[2] + to[2]], 0.5);
        const crooked = length(cross(unit(sub(to, from)), turned(along)));
        return length(sub(middle, turned(at))) < 0.01 && crooked < 0.05;
      });
      expect([k, inside]).toEqual([k, true]);
    }
  }
});
