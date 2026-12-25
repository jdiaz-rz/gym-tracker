import { gripOf, machine3D } from '../machine-3d';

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
