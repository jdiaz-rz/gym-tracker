// English names for what ships with the app: exercises, their variants and the example routine.
// Approved list; the database keeps the Spanish names (see db/factory-names.ts).

export type FactoryNames = {
  /** By exercise id: the name and, after it, other names people search for. */
  exercises: Record<string, [name: string, ...aliases: string[]]>;
  /** By the Spanish factory name. */
  variants: Record<string, string>;
  /** By the Spanish text: the example routine's names and notes, and the names new ones start with. */
  routine: Record<string, string>;
  /** What a copy's name starts with. */
  copyOf: string;
};

export const factory: FactoryNames = {
  exercises: {
    // Chest
    'press-banca': ['Bench press'],
    'press-pecho-sentado': ['Seated machine chest press'],
    'press-inclinado': ['Incline press', 'incline bench press'],
    'press-declinado': ['Decline press', 'decline bench press'],
    'peck-deck': ['Machine chest fly', 'pec deck', 'butterfly'],
    aperturas: ['Chest fly', 'dumbbell fly', 'cable fly', 'flyes'],
    'cruce-polea': ['High-to-low cable crossover', 'cable fly'],
    'cruce-polea-bajo': ['Low-to-high cable crossover', 'cable fly'],
    flexiones: ['Push-ups', 'pushups', 'press-up'],
    // Back
    'remo-t': ['T-bar row', 'landmine row'],
    'jalon-pecho': ['Wide-grip lat pulldown'],
    'jalon-pecho-neutro': ['Neutral-grip lat pulldown', 'close grip lat pulldown'],
    'remo-sentado-polea': ['V-grip seated cable row', 'close grip row', 'low row'],
    'remo-sentado-polea-ancho': ['Wide-grip seated cable row', 'low row'],
    'pull-over': ['Cable pullover', 'straight arm pulldown'],
    'pullover-mancuerna': ['Dumbbell pullover'],
    'pullover-maquina': ['Machine pullover'],
    'extension-lumbar': ['Back extension', 'hyperextension', 'lower back'],
    dominadas: ['Pull-ups', 'pullups', 'chin-ups', 'chinups'],
    'remo-barra': ['Barbell row', 'bent over row'],
    'remo-mancuerna': ['Dumbbell row', 'one arm row'],
    'remo-maquina': ['Machine row'],
    encogimientos: ['Shrugs'],
    // Shoulders
    'press-militar': ['Overhead press', 'shoulder press', 'military press', 'ohp'],
    'elevaciones-laterales': ['Lateral raises', 'side raises'],
    'elevaciones-frontales': ['Front raises'],
    'face-pull': ['Face pull'],
    pajaros: ['Rear delt fly', 'bent over fly'],
    'aperturas-invertidas-maquina': ['Machine reverse fly', 'reverse pec deck', 'rear delt machine'],
    // Triceps
    'press-banca-cerrado': ['Close-grip bench press'],
    fondos: ['Dips'],
    'extension-triceps-polea': ['Rope triceps pushdown', 'tricep pressdown'],
    'extension-triceps-polea-barra': ['Straight-bar triceps pushdown', 'tricep pressdown'],
    'extension-triceps-polea-barra-v': ['V-bar triceps pushdown', 'tricep pressdown'],
    'patada-burro-sobre-cabeza': ['Facing-away cable triceps extension', 'overhead cable extension'],
    'extension-sobre-cabeza': ['Overhead triceps extension', 'french press'],
    'press-frances': ['Skull crusher', 'lying triceps extension'],
    'patada-triceps': ['Triceps kickback'],
    // Biceps
    'curl-martillo': ['Hammer curl'],
    'curl-predicador': ['Preacher curl'],
    'curl-barra': ['Barbell curl'],
    'curl-mancuernas': ['Dumbbell curl', 'biceps curl'],
    'curl-inclinado': ['Incline dumbbell curl'],
    'curl-polea': ['Cable curl'],
    // Legs
    'curl-femoral-sentado': ['Seated leg curl', 'hamstring curl'],
    'curl-femoral-tumbado': ['Lying leg curl', 'hamstring curl'],
    'sentadilla-hack': ['Hack squat'],
    'hip-thrust': ['Hip thrust', 'glute bridge'],
    'peso-muerto': ['Conventional deadlift'],
    'peso-muerto-rumano': ['Romanian deadlift'],
    'peso-muerto-sumo': ['Sumo deadlift'],
    'peso-muerto-piernas-rigidas': ['Stiff-leg deadlift', 'straight leg deadlift'],
    'extension-cuadriceps': ['Leg extension', 'quad extension'],
    abductor: ['Hip abduction', 'outer thigh'],
    aductor: ['Hip adduction', 'inner thigh'],
    sentadilla: ['Squat', 'back squat'],
    'sentadilla-goblet': ['Goblet squat'],
    prensa: ['Leg press'],
    zancadas: ['Lunges'],
    'sentadilla-bulgara': ['Bulgarian split squat'],
    'pantorrilla-pie': ['Standing calf raise'],
    'pantorrilla-sentado': ['Seated calf raise'],
    // Abs
    'curl-abdomen': ['Crunch', 'ab crunch', 'sit-up'],
    'elevacion-piernas': ['Hanging leg raise'],
    'elevacion-piernas-paralelas': ["Captain's chair leg raise", 'captains chair', 'knee raise'],
    'lenador-polea': ['Cable woodchopper', 'wood chop'],
  },
  variants: {
    Barra: 'Barbell',
    'Barra EZ': 'EZ bar',
    'Barra recta': 'Straight bar',
    'Barra en esquina': 'Landmine',
    Mancuernas: 'Dumbbells',
    Mancuerna: 'Dumbbell',
    Máquina: 'Machine',
    'Máquina Smith': 'Smith machine',
    'Máquina asistida': 'Assisted machine',
    'Máquina de fondos': 'Dip machine',
    Polea: 'Cable',
    'Polea de rodillas': 'Kneeling cable',
    Disco: 'Plate',
    'Banco con discos': 'Bench with plates',
    'Peso corporal': 'Bodyweight',
    'Peso corporal / lastre': 'Bodyweight / added weight',
    'Paralelas (peso corporal / lastre)': 'Parallel bars (bodyweight / added weight)',
    'Prensa 45°': '45° leg press',
    Horizontal: 'Horizontal',
    'En el suelo': 'On the floor',
  },
  routine: {
    'Arnold Split – Prioridad pecho y tríceps': 'Arnold Split – Chest and triceps priority',
    'Pecho/Espalda': 'Chest/Back',
    'Brazo/Hombro': 'Arms/Shoulders',
    Pierna: 'Legs',
    'Con lastre': 'With added weight',
    'En polea': 'On the cable',
    'No unilateral': 'Both arms together',
    'Rutina nueva': 'New routine',
    'Día nuevo': 'New day',
    'Día guardado': 'Saved day',
  },
  copyOf: 'Copy of ',
};
