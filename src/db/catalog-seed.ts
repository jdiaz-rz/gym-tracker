// Catálogo de fábrica. Los ids son estables y no se renombran ni reutilizan (ADR 0002).
// Para ampliar el catálogo: agregar las entradas aquí y una migración nueva que las inserte
// con INSERT OR IGNORE.
import type { Muscle } from '@/domain/anatomy';
import type { Equipment, ExerciseKind } from '@/domain/catalog';

export type SeedVariant = { id: string; name: string; equipment: Equipment };
export type SeedExercise = {
  id: string;
  name: string;
  aliases: string[];
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  kind: ExerciseKind;
  /** La primera es la variante por defecto. */
  variants: SeedVariant[];
};

type V = [suffix: string, name: string, equipment: Equipment];

function ex(
  id: string,
  name: string,
  primaryMuscle: Muscle,
  secondaryMuscles: Muscle[],
  kind: ExerciseKind,
  variants: V[],
  aliases: string[] = [],
): SeedExercise {
  return {
    id,
    name,
    aliases,
    primaryMuscle,
    secondaryMuscles,
    kind,
    variants: variants.map(([suffix, vName, equipment]) => ({ id: `${id}.${suffix}`, name: vName, equipment })),
  };
}

const C = 'compuesto';
const A = 'aislamiento';

export const CATALOG_SEED: SeedExercise[] = [
  // Pecho
  ex(
    'press-banca',
    'Press banca',
    'pecho',
    ['triceps', 'deltoide_anterior'],
    C,
    [
      ['barra', 'Barra', 'barra'],
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['smith', 'Smith', 'smith'],
      ['maquina', 'Máquina', 'maquina'],
    ],
    ['banca', 'bench'],
  ),
  ex(
    'press-pecho-sentado',
    'Press sentado en máquina',
    'pecho',
    ['triceps', 'deltoide_anterior'],
    C,
    [['maquina', 'Máquina', 'maquina']],
    ['press de pecho', 'chest press'],
  ),
  ex('press-inclinado', 'Press inclinado', 'pecho', ['deltoide_anterior', 'triceps'], C, [
    ['barra', 'Barra', 'barra'],
    ['mancuernas', 'Mancuernas', 'mancuernas'],
    ['maquina', 'Máquina', 'maquina'],
    ['smith', 'Smith', 'smith'],
  ]),
  ex('press-declinado', 'Press declinado', 'pecho', ['triceps'], C, [
    ['barra', 'Barra', 'barra'],
    ['maquina', 'Máquina', 'maquina'],
  ]),
  ex('peck-deck', 'Peck deck', 'pecho', [], A, [['maquina', 'Máquina', 'maquina']], ['pec deck', 'mariposa']),
  ex('aperturas', 'Aperturas', 'pecho', [], A, [
    ['mancuernas', 'Mancuernas', 'mancuernas'],
    ['polea', 'Polea', 'polea'],
  ]),
  ex(
    'cruce-polea',
    'Cruce en polea',
    'pecho',
    [],
    A,
    [
      ['alta', 'Polea alta', 'polea'],
      ['baja', 'Polea baja', 'polea'],
    ],
    ['crossover'],
  ),
  ex(
    'flexiones',
    'Flexiones',
    'pecho',
    ['triceps', 'deltoide_anterior'],
    C,
    [['corporal', 'Peso corporal', 'peso_corporal']],
    ['lagartijas'],
  ),

  // Espalda
  ex('remo-t', 'Remo T', 'espalda_media', ['dorsal', 'biceps'], C, [
    ['maquina', 'Máquina', 'maquina'],
    ['landmine', 'Barra en esquina', 'barra'],
  ]),
  ex(
    'jalon-pecho',
    'Jalón al pecho',
    'dorsal',
    ['biceps'],
    C,
    [
      ['ancho', 'Polea agarre ancho', 'polea'],
      ['neutro', 'Polea agarre neutro', 'polea'],
      ['maquina', 'Máquina', 'maquina'],
    ],
    ['jalon'],
  ),
  ex(
    'remo-sentado-polea',
    'Remo sentado en polea',
    'espalda_media',
    ['dorsal', 'biceps'],
    C,
    [
      ['v', 'Agarre V', 'polea'],
      ['ancho', 'Agarre ancho', 'polea'],
    ],
    ['remo v', 'remo bajo'],
  ),
  ex(
    'pull-over',
    'Pull over',
    'dorsal',
    ['pecho'],
    A,
    [
      ['polea', 'Polea', 'polea'],
      ['mancuerna', 'Mancuerna', 'mancuernas'],
      ['maquina', 'Máquina', 'maquina'],
    ],
    ['pullover'],
  ),
  ex(
    'extension-lumbar',
    'Extensión lumbar',
    'lumbar',
    ['gluteo', 'isquios'],
    A,
    [
      ['maquina', 'Máquina', 'maquina'],
      ['discos', 'Banco con discos', 'discos'],
    ],
    ['maquina lumbar', 'lumbar con discos', 'hiperextension'],
  ),
  ex(
    'dominadas',
    'Dominadas',
    'dorsal',
    ['biceps'],
    C,
    [
      ['corporal', 'Peso corporal / lastre', 'peso_corporal'],
      ['asistida', 'Máquina asistida', 'maquina'],
    ],
    ['pull ups'],
  ),
  ex('remo-barra', 'Remo con barra', 'espalda_media', ['dorsal', 'biceps', 'lumbar'], C, [['barra', 'Barra', 'barra']]),
  ex('remo-mancuerna', 'Remo con mancuerna', 'dorsal', ['espalda_media', 'biceps'], C, [
    ['mancuerna', 'Mancuerna', 'mancuernas'],
  ]),
  ex('remo-maquina', 'Remo en máquina', 'espalda_media', ['dorsal', 'biceps'], C, [['maquina', 'Máquina', 'maquina']]),
  ex('peso-muerto', 'Peso muerto', 'lumbar', ['gluteo', 'isquios', 'trapecio'], C, [['barra', 'Barra', 'barra']]),
  ex(
    'encogimientos',
    'Encogimientos',
    'trapecio',
    [],
    A,
    [
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['barra', 'Barra', 'barra'],
      ['maquina', 'Máquina', 'maquina'],
    ],
    ['shrugs'],
  ),

  // Hombros
  ex(
    'press-militar',
    'Press militar',
    'deltoide_anterior',
    ['triceps', 'deltoide_lateral'],
    C,
    [
      ['barra', 'Barra', 'barra'],
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['maquina', 'Máquina', 'maquina'],
      ['smith', 'Smith', 'smith'],
    ],
    ['press hombro'],
  ),
  ex(
    'elevaciones-laterales',
    'Elevaciones laterales',
    'deltoide_lateral',
    [],
    A,
    [
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['polea', 'Polea', 'polea'],
      ['maquina', 'Máquina', 'maquina'],
    ],
    ['laterales', 'laterales de hombro'],
  ),
  ex(
    'elevaciones-frontales',
    'Elevaciones frontales',
    'deltoide_anterior',
    [],
    A,
    [
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['polea', 'Polea', 'polea'],
      ['disco', 'Disco', 'discos'],
    ],
    ['frontales'],
  ),
  ex('face-pull', 'Face pull', 'deltoide_posterior', ['trapecio'], A, [['polea', 'Polea con cuerda', 'polea']]),
  ex(
    'pajaros',
    'Pájaros',
    'deltoide_posterior',
    [],
    A,
    [
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['maquina', 'Peck deck invertido', 'maquina'],
      ['polea', 'Polea', 'polea'],
    ],
    ['posterior', 'reverse fly'],
  ),

  // Brazos
  ex(
    'fondos',
    'Fondos',
    'triceps',
    ['pecho', 'deltoide_anterior'],
    C,
    [
      ['corporal', 'Paralelas (peso corporal / lastre)', 'peso_corporal'],
      ['maquina', 'Máquina de fondos', 'maquina'],
      ['asistida', 'Máquina asistida', 'maquina'],
    ],
    ['dips'],
  ),
  ex(
    'extension-triceps-polea',
    'Extensión de tríceps en polea',
    'triceps',
    [],
    A,
    [
      ['cuerda', 'Cuerda', 'polea'],
      ['barra-recta', 'Barra recta', 'polea'],
      ['barra-v', 'Barra V', 'polea'],
    ],
    ['pushdown', 'jalon de triceps'],
  ),
  ex('patada-burro-sobre-cabeza', 'Patada de burro sobre la cabeza', 'triceps', [], A, [['polea', 'Polea', 'polea']]),
  ex(
    'extension-sobre-cabeza',
    'Extensión sobre la cabeza',
    'triceps',
    [],
    A,
    [
      ['mancuerna', 'Mancuerna', 'mancuernas'],
      ['polea', 'Polea', 'polea'],
      ['barra-ez', 'Barra EZ', 'barra_ez'],
      ['maquina', 'Máquina', 'maquina'],
    ],
    ['extension de triceps tras nuca'],
  ),
  ex(
    'press-frances',
    'Press francés',
    'triceps',
    [],
    A,
    [
      ['barra-ez', 'Barra EZ', 'barra_ez'],
      ['mancuernas', 'Mancuernas', 'mancuernas'],
    ],
    ['rompecraneos', 'skull crusher'],
  ),
  ex('patada-triceps', 'Patada de tríceps', 'triceps', [], A, [
    ['mancuerna', 'Mancuerna', 'mancuernas'],
    ['polea', 'Polea', 'polea'],
  ]),
  ex('curl-martillo', 'Curl martillo', 'biceps', ['antebrazo'], A, [
    ['mancuernas', 'Mancuernas', 'mancuernas'],
    ['polea', 'Polea con cuerda', 'polea'],
  ]),
  ex(
    'curl-predicador',
    'Curl predicador',
    'biceps',
    [],
    A,
    [
      ['maquina', 'Máquina', 'maquina'],
      ['barra-ez', 'Barra EZ', 'barra_ez'],
      ['polea', 'Polea', 'polea'],
      ['mancuerna', 'Mancuerna', 'mancuernas'],
    ],
    ['predicador', 'scott'],
  ),
  ex('curl-barra', 'Curl con barra', 'biceps', ['antebrazo'], A, [
    ['barra', 'Barra recta', 'barra'],
    ['barra-ez', 'Barra EZ', 'barra_ez'],
  ]),
  ex('curl-mancuernas', 'Curl con mancuernas', 'biceps', [], A, [
    ['de-pie', 'De pie', 'mancuernas'],
    ['inclinado', 'Banco inclinado', 'mancuernas'],
  ]),
  ex('curl-polea', 'Curl en polea', 'biceps', [], A, [['polea', 'Polea', 'polea']]),

  // Piernas
  ex(
    'curl-femoral-sentado',
    'Curl femoral sentado',
    'isquios',
    [],
    A,
    [['maquina', 'Máquina', 'maquina']],
    ['isquios sentado'],
  ),
  ex(
    'curl-femoral-tumbado',
    'Curl femoral tumbado',
    'isquios',
    [],
    A,
    [['maquina', 'Máquina', 'maquina']],
    ['isquios acostado'],
  ),
  ex('sentadilla-hack', 'Sentadilla hack', 'cuadriceps', ['gluteo'], C, [['maquina', 'Máquina', 'maquina']], ['hack']),
  ex(
    'hip-thrust',
    'Hip thrust',
    'gluteo',
    ['isquios'],
    C,
    [
      ['barra', 'Barra', 'barra'],
      ['maquina', 'Máquina', 'maquina'],
      ['smith', 'Smith', 'smith'],
    ],
    ['empuje de cadera'],
  ),
  ex(
    'peso-muerto-rumano',
    'Peso muerto rumano',
    'isquios',
    ['gluteo', 'lumbar'],
    C,
    [
      ['barra', 'Barra', 'barra'],
      ['mancuernas', 'Mancuernas', 'mancuernas'],
    ],
    ['rumano', 'rdl'],
  ),
  ex(
    'peso-muerto-sumo',
    'Peso muerto sumo',
    'gluteo',
    ['cuadriceps', 'isquios', 'lumbar'],
    C,
    [
      ['barra', 'Barra', 'barra'],
      ['mancuerna', 'Mancuerna', 'mancuernas'],
    ],
    ['sumo'],
  ),
  ex(
    'peso-muerto-piernas-rigidas',
    'Peso muerto con piernas rígidas',
    'isquios',
    ['gluteo', 'lumbar'],
    C,
    [
      ['barra', 'Barra', 'barra'],
      ['mancuernas', 'Mancuernas', 'mancuernas'],
    ],
    ['piernas rigidas', 'stiff'],
  ),
  ex(
    'extension-cuadriceps',
    'Extensión de cuádriceps',
    'cuadriceps',
    [],
    A,
    [['maquina', 'Máquina', 'maquina']],
    ['extension de piernas'],
  ),
  ex('abductor', 'Abductor', 'abductores', ['gluteo'], A, [['maquina', 'Máquina', 'maquina']]),
  ex('aductor', 'Aductor', 'aductores', [], A, [['maquina', 'Máquina', 'maquina']], ['adductor']),
  ex('sentadilla', 'Sentadilla', 'cuadriceps', ['gluteo', 'lumbar'], C, [
    ['barra', 'Barra', 'barra'],
    ['smith', 'Smith', 'smith'],
    ['goblet', 'Goblet (mancuerna)', 'mancuernas'],
  ]),
  ex(
    'prensa',
    'Prensa de piernas',
    'cuadriceps',
    ['gluteo'],
    C,
    [
      ['45', 'Prensa 45°', 'maquina'],
      ['horizontal', 'Horizontal', 'maquina'],
    ],
    ['prensa'],
  ),
  ex(
    'zancadas',
    'Zancadas',
    'cuadriceps',
    ['gluteo'],
    C,
    [
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['barra', 'Barra', 'barra'],
      ['smith', 'Smith', 'smith'],
    ],
    ['estocadas', 'lunges'],
  ),
  ex(
    'sentadilla-bulgara',
    'Sentadilla búlgara',
    'cuadriceps',
    ['gluteo'],
    C,
    [
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['smith', 'Smith', 'smith'],
    ],
    ['bulgara'],
  ),
  ex(
    'pantorrilla-pie',
    'Pantorrilla de pie',
    'pantorrilla',
    [],
    A,
    [
      ['maquina', 'Máquina', 'maquina'],
      ['smith', 'Smith', 'smith'],
    ],
    ['gemelos'],
  ),
  ex(
    'pantorrilla-sentado',
    'Pantorrilla sentado',
    'pantorrilla',
    [],
    A,
    [['maquina', 'Máquina', 'maquina']],
    ['soleo'],
  ),

  // Core
  ex(
    'curl-abdomen',
    'Curl para abdomen',
    'abdomen',
    [],
    A,
    [
      ['maquina', 'Máquina', 'maquina'],
      ['polea', 'Polea de rodillas', 'polea'],
      ['suelo', 'En el suelo', 'peso_corporal'],
    ],
    ['crunch', 'abdominales'],
  ),
  ex('elevacion-piernas', 'Elevación de piernas', 'abdomen', [], A, [
    ['colgado', 'Colgado', 'peso_corporal'],
    ['paralelas', 'En paralelas', 'peso_corporal'],
  ]),
  ex('lenador-polea', 'Leñador en polea', 'oblicuos', ['abdomen'], A, [['polea', 'Polea', 'polea']], ['woodchopper']),
];
