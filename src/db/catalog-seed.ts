// Catálogo de fábrica. Los ids son estables y no se renombran ni reutilizan (ADR 0002).
// Un ejercicio es un movimiento con su agarre o posición; sus variantes son solo el equipo.
// Una variante que pasó a otro ejercicio conserva su id (p. ej. 'jalon-pecho.neutro'), para no
// perder sus series, metas y fotos; ver catalog-fixes.ts.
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
  /** Se mide por tiempo y no por repeticiones. */
  timed?: boolean;
  /** La primera es la variante por defecto. */
  variants: SeedVariant[];
};

/** El sufijo se une al id del ejercicio; si trae un punto, ya es el id completo de la variante. */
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
    variants: variants.map(([suffix, vName, equipment]) => ({
      id: suffix.includes('.') ? suffix : `${id}.${suffix}`,
      name: vName,
      equipment,
    })),
  };
}

const byTime = (e: SeedExercise): SeedExercise => ({ ...e, timed: true });

const C = 'compuesto';
const A = 'aislamiento';

export const CATALOG_SEED: SeedExercise[] = [
  // Pecho
  ex(
    'press-banca',
    'Press de banca',
    'pecho',
    ['triceps', 'deltoide_anterior'],
    C,
    [
      ['barra', 'Barra', 'barra'],
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['smith', 'Máquina Smith', 'smith'],
      ['maquina', 'Máquina', 'maquina'],
    ],
    ['press banca', 'banca', 'bench'],
  ),
  ex(
    'press-banca-cerrado',
    'Press de banca agarre cerrado',
    'triceps',
    ['pecho', 'deltoide_anterior'],
    C,
    [
      ['barra', 'Barra', 'barra'],
      ['smith', 'Máquina Smith', 'smith'],
    ],
    ['press cerrado', 'press banca cerrado', 'close grip'],
  ),
  ex(
    'press-pecho-sentado',
    'Press de pecho en máquina sentado',
    'pecho',
    ['triceps', 'deltoide_anterior'],
    C,
    [['maquina', 'Máquina', 'maquina']],
    ['press sentado en maquina', 'press de pecho', 'chest press'],
  ),
  ex('press-inclinado', 'Press inclinado', 'pecho', ['deltoide_anterior', 'triceps'], C, [
    ['barra', 'Barra', 'barra'],
    ['mancuernas', 'Mancuernas', 'mancuernas'],
    ['maquina', 'Máquina', 'maquina'],
    ['smith', 'Máquina Smith', 'smith'],
  ]),
  ex('press-declinado', 'Press declinado', 'pecho', ['triceps'], C, [
    ['barra', 'Barra', 'barra'],
    ['maquina', 'Máquina', 'maquina'],
  ]),
  ex(
    'peck-deck',
    'Aperturas en máquina',
    'pecho',
    [],
    A,
    [['maquina', 'Máquina', 'maquina']],
    ['peck deck', 'pec deck', 'mariposa'],
  ),
  ex('aperturas', 'Aperturas', 'pecho', [], A, [
    ['mancuernas', 'Mancuernas', 'mancuernas'],
    ['polea', 'Polea', 'polea'],
  ]),
  ex(
    'cruce-polea',
    'Cruce de poleas desde arriba',
    'pecho',
    [],
    A,
    [['alta', 'Polea', 'polea']],
    ['cruce en polea', 'crossover', 'polea alta'],
  ),
  ex(
    'cruce-polea-bajo',
    'Cruce de poleas desde abajo',
    'pecho',
    ['deltoide_anterior'],
    A,
    [['cruce-polea.baja', 'Polea', 'polea']],
    ['cruce en polea', 'crossover', 'polea baja'],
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
  ex(
    'remo-t',
    'Remo en T',
    'espalda_media',
    ['dorsal', 'biceps'],
    C,
    [
      ['maquina', 'Máquina', 'maquina'],
      ['landmine', 'Barra en esquina', 'barra'],
    ],
    ['remo t', 't bar'],
  ),
  ex(
    'jalon-pecho',
    'Jalón al pecho agarre ancho',
    'dorsal',
    ['biceps'],
    C,
    [
      ['ancho', 'Polea', 'polea'],
      ['maquina', 'Máquina', 'maquina'],
    ],
    ['jalon al pecho', 'lat pulldown'],
  ),
  ex(
    'jalon-pecho-neutro',
    'Jalón al pecho agarre neutro',
    'dorsal',
    ['biceps'],
    C,
    [['jalon-pecho.neutro', 'Polea', 'polea']],
    ['jalon al pecho', 'agarre cerrado'],
  ),
  ex(
    'remo-sentado-polea',
    'Remo sentado en polea agarre en V',
    'espalda_media',
    ['dorsal', 'biceps'],
    C,
    [['v', 'Polea', 'polea']],
    ['remo sentado en polea', 'remo v', 'remo bajo', 'triangulo'],
  ),
  ex(
    'remo-sentado-polea-ancho',
    'Remo sentado en polea agarre ancho',
    'espalda_media',
    ['dorsal', 'deltoide_posterior'],
    C,
    [['remo-sentado-polea.ancho', 'Polea', 'polea']],
    ['remo sentado en polea', 'remo bajo'],
  ),
  ex(
    'pull-over',
    'Pullover en polea',
    'dorsal',
    ['pecho'],
    A,
    [['polea', 'Polea', 'polea']],
    ['pull over', 'jalon con brazos rectos'],
  ),
  ex(
    'pullover-mancuerna',
    'Pullover con mancuerna',
    'dorsal',
    ['pecho'],
    A,
    [['pull-over.mancuerna', 'Mancuerna', 'mancuernas']],
    ['pull over'],
  ),
  ex(
    'pullover-maquina',
    'Pullover en máquina',
    'dorsal',
    ['pecho'],
    A,
    [['pull-over.maquina', 'Máquina', 'maquina']],
    ['pull over'],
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
  ex(
    'peso-muerto',
    'Peso muerto convencional',
    'lumbar',
    ['gluteo', 'isquios', 'trapecio'],
    C,
    [['barra', 'Barra', 'barra']],
    ['deadlift'],
  ),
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
      ['smith', 'Máquina Smith', 'smith'],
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
  ex(
    'face-pull',
    'Face pull',
    'deltoide_posterior',
    ['trapecio'],
    A,
    [['polea', 'Polea', 'polea']],
    ['jalon a la cara', 'tiron a la cara'],
  ),
  ex(
    'pajaros',
    'Pájaros',
    'deltoide_posterior',
    [],
    A,
    [
      ['mancuernas', 'Mancuernas', 'mancuernas'],
      ['polea', 'Polea', 'polea'],
    ],
    ['posterior', 'reverse fly'],
  ),
  ex(
    'aperturas-invertidas-maquina',
    'Aperturas invertidas en máquina',
    'deltoide_posterior',
    ['espalda_media'],
    A,
    [['pajaros.maquina', 'Máquina', 'maquina']],
    ['peck deck invertido', 'pec deck invertido', 'pajaros', 'reverse fly'],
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
    'Extensión de tríceps en polea con cuerda',
    'triceps',
    [],
    A,
    [['cuerda', 'Polea', 'polea']],
    ['pushdown', 'jalon de triceps'],
  ),
  ex(
    'extension-triceps-polea-barra',
    'Extensión de tríceps en polea con barra',
    'triceps',
    [],
    A,
    [['extension-triceps-polea.barra-recta', 'Polea', 'polea']],
    ['pushdown', 'jalon de triceps', 'barra recta'],
  ),
  ex(
    'extension-triceps-polea-barra-v',
    'Extensión de tríceps en polea con barra V',
    'triceps',
    [],
    A,
    [['extension-triceps-polea.barra-v', 'Polea', 'polea']],
    ['pushdown', 'jalon de triceps'],
  ),
  ex(
    'patada-burro-sobre-cabeza',
    'Extensión de tríceps en polea alta, de espaldas',
    'triceps',
    [],
    A,
    [['polea', 'Polea', 'polea']],
    ['patada de burro sobre la cabeza', 'patada de burro'],
  ),
  ex(
    'extension-sobre-cabeza',
    'Extensión de tríceps sobre la cabeza',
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
    ['polea', 'Polea', 'polea'],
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
  ex('curl-mancuernas', 'Curl con mancuernas', 'biceps', [], A, [['de-pie', 'Mancuernas', 'mancuernas']]),
  ex(
    'curl-inclinado',
    'Curl inclinado con mancuernas',
    'biceps',
    [],
    A,
    [['curl-mancuernas.inclinado', 'Mancuernas', 'mancuernas']],
    ['curl en banco inclinado'],
  ),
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
    'Curl femoral acostado',
    'isquios',
    [],
    A,
    [['maquina', 'Máquina', 'maquina']],
    ['curl femoral tumbado', 'isquios acostado'],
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
      ['smith', 'Máquina Smith', 'smith'],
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
  ex('abductor', 'Abductores', 'abductores', ['gluteo'], A, [['maquina', 'Máquina', 'maquina']], ['abductor']),
  ex('aductor', 'Aductores', 'aductores', [], A, [['maquina', 'Máquina', 'maquina']], ['aductor', 'adductor']),
  ex('sentadilla', 'Sentadilla', 'cuadriceps', ['gluteo', 'lumbar'], C, [
    ['barra', 'Barra', 'barra'],
    ['smith', 'Máquina Smith', 'smith'],
  ]),
  ex(
    'sentadilla-goblet',
    'Sentadilla goblet',
    'cuadriceps',
    ['gluteo'],
    C,
    [['sentadilla.goblet', 'Mancuerna', 'mancuernas']],
    ['goblet', 'sentadilla con mancuerna'],
  ),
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
      ['smith', 'Máquina Smith', 'smith'],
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
      ['smith', 'Máquina Smith', 'smith'],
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
      ['smith', 'Máquina Smith', 'smith'],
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
    'Crunch abdominal',
    'abdomen',
    [],
    A,
    [
      ['maquina', 'Máquina', 'maquina'],
      ['polea', 'Polea de rodillas', 'polea'],
      ['suelo', 'En el suelo', 'peso_corporal'],
    ],
    ['curl para abdomen', 'abdominales'],
  ),
  ex(
    'elevacion-piernas',
    'Elevación de piernas colgado',
    'abdomen',
    [],
    A,
    [['colgado', 'Peso corporal', 'peso_corporal']],
    ['elevacion de piernas'],
  ),
  ex(
    'elevacion-piernas-paralelas',
    'Elevación de piernas en paralelas',
    'abdomen',
    [],
    A,
    [['elevacion-piernas.paralelas', 'Peso corporal', 'peso_corporal']],
    ['elevacion de piernas', 'silla romana'],
  ),
  ex('lenador-polea', 'Leñador en polea', 'oblicuos', ['abdomen'], A, [['polea', 'Polea', 'polea']], ['woodchopper']),

  // Por tiempo
  byTime(
    ex(
      'plancha',
      'Plancha',
      'abdomen',
      ['oblicuos'],
      A,
      [['suelo', 'En el suelo', 'peso_corporal']],
      ['plancha frontal', 'plank'],
    ),
  ),
  byTime(
    ex(
      'plancha-lateral',
      'Plancha lateral',
      'oblicuos',
      ['abdomen'],
      A,
      [['suelo', 'En el suelo', 'peso_corporal']],
      ['side plank'],
    ),
  ),
  byTime(
    ex(
      'hollow-hold',
      'Hollow hold',
      'abdomen',
      [],
      A,
      [['suelo', 'En el suelo', 'peso_corporal']],
      ['barquito', 'cuerpo hueco', 'hollow body'],
    ),
  ),
  byTime(
    ex(
      'colgarse-barra',
      'Colgarse de la barra',
      'antebrazo',
      ['dorsal'],
      A,
      [['colgado', 'Peso corporal', 'peso_corporal']],
      ['colgado', 'dead hang'],
    ),
  ),
  byTime(
    ex(
      'sentadilla-pared',
      'Sentadilla en la pared',
      'cuadriceps',
      ['gluteo'],
      A,
      [['pared', 'Peso corporal', 'peso_corporal']],
      ['isometrica', 'wall sit'],
    ),
  ),
  byTime(
    ex(
      'paseo-granjero',
      'Paseo del granjero',
      'antebrazo',
      ['trapecio'],
      C,
      [['mancuernas', 'Mancuernas', 'mancuernas']],
      ['caminata del granjero', 'farmer walk', 'farmer carry'],
    ),
  ),
];

/** Los músculos que trabaja una variante de fábrica; null si no es de fábrica. */
export function workedBy(variantId: string): { main: Muscle; helpers: Muscle[] } | null {
  const found = CATALOG_SEED.find((e) => e.variants.some((v) => v.id === variantId));
  return found ? { main: found.primaryMuscle, helpers: found.secondaryMuscles } : null;
}
