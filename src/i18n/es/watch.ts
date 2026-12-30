// Textos de la conexión con el reloj.
/** Los que un reloj marca más seguido; el número es el de Android. */
const TYPES: Partial<Record<number, string>> = {
  5: 'Bicicleta estática',
  8: 'Calistenia',
  10: 'Baile',
  20: 'Intervalos intensos',
  41: 'Fútbol',
  44: 'Escaleras',
  46: 'Estiramientos',
  48: 'Natación',
  49: 'Natación',
  57: 'Yoga',
  59: 'Escaladora',
  60: 'Elíptica',
};

export const watch = {
  row: 'Tu reloj',
  rowOn: 'Conectado',
  rowOff: 'Pulso y calorías de tus entrenos',
  intro: 'Junta lo que mide tu reloj Samsung con lo que anotas aquí.',
  sample: { title: 'Así saldría en un entreno', note: 'Un ejemplo' },
  steps: {
    title: 'Para conectarlo',
    share: 'Deja que Samsung Health comparta',
    shareText: 'En Samsung Health entra a Ajustes, luego a Health Connect, y permite que escriba tus datos.',
    open: 'Abrir Samsung Health',
    notFound: 'Samsung Health no está en este celular.',
    read: 'Deja que Fortka los lea',
    readText: 'Tu celular te pregunta qué datos quieres compartir. Puedes desconectarlo cuando quieras.',
    train: 'Entrena con el reloj puesto',
    trainText: 'Lo que mida llega solo, unos minutos después de terminar.',
  },
  connect: 'Conectar mi reloj',
  reads: {
    title: 'Qué lee',
    note: 'Solo mientras entrenas o sales',
    list: ['Pulso promedio y máximo', 'Calorías de ese rato', 'Distancia y pasos de tus salidas'],
    why: 'Es para mostrarlo junto a cada entreno y cada salida, y para ofrecerte las salidas que solo midió el reloj. No cambia tus series, tus récords ni tus rangos.',
    never: 'No lee tu sueño, tu peso ni los pasos del día. Tampoco escribe nada en Samsung Health.',
  },
  where: {
    title: 'Dónde queda',
    note: 'Solo en este celular',
    text: 'También entra en tu copia de seguridad. Si no le pones contraseña, guarda ese archivo donde solo tú lo veas.',
  },
  /** Android 13 o anterior, o la web. */
  unavailable: 'Solo se puede en un celular con Android 14 o más nuevo.',
  on: 'Conectado',
  searching: 'Buscando…',
  search: 'Buscar',
  /** `ago`: minutos. */
  searched: (ago: number) =>
    ago < 1
      ? 'Ya está al día'
      : ago === 1
        ? 'Buscó hace 1 minuto'
        : `Buscó hace ${ago < 60 ? `${ago} minutos` : 'más de una hora'}`,
  notSearched: 'Busca al abrir la app',
  nothing: 'Todavía no llega nada',
  none: 'No llegó ningún entreno de los últimos 30 días. Revisa que Samsung Health tenga permiso de escribir en Health Connect y que el reloj ya se haya sincronizado con el celular.',
  /** `what`: «del pulso y de los pasos». */
  missing: (what: string) => `Falta el permiso ${what}`,
  /** `what`: «calorías, distancia y pasos». */
  rest: (what: string) => `Lo demás sí llega: ${what}.`,
  noPermission: 'Sin él no llega ningún entreno.',
  allow: 'Dar permiso',
  names: { entrenos: 'entrenos', pulso: 'pulso', calorias: 'calorías', distancia: 'distancia', pasos: 'pasos' },
  ofNames: {
    entrenos: 'de los entrenos',
    pulso: 'del pulso',
    calorias: 'de las calorías',
    distancia: 'de la distancia',
    pasos: 'de los pasos',
  },
  failed: 'No se pudo leer Health Connect. Inténtalo de nuevo en un momento.',
  manage: 'Permisos en Android',
  manageHint: 'Elige qué datos puede leer Fortka',
  last: 'Lo último que llegó',
  /** Debajo de cada número. */
  facts: {
    pulse: 'pulso',
    calories: 'calorías',
    lasted: 'duró',
    distance: 'distancia',
    steps: 'pasos',
    route: 'recorrido',
    missing: 'Falta',
    withMap: 'Con mapa',
  },
  unused: {
    title: (n: number) => (n === 1 ? '1 que no se usa' : `${n} que no se usan`),
    name: (type: number): string => TYPES[type] ?? 'Entrenamiento',
    /** «Entrenamiento, el jueves». */
    when: (name: string, day: string) => `${name}, ${day}`,
    sin_nombre:
      'El reloj no dijo qué ejercicio fue. Si anotas series en ese rato, o hasta tres horas después, cuenta como gimnasio.',
    corto: 'Dura menos de un minuto.',
    otro: 'No es un deporte de la app, y a esa hora no anotaste series.',
  },
  /** Los números de un entreno o una salida. */
  measured: {
    title: 'Según tu reloj',
    note: 'Pulso en latidos por minuto',
    waiting: 'Si entrenaste con él, aparece aquí cuando se sincronice con el celular.',
    pulse: 'Pulso',
    max: 'Máximo',
    calories: 'Calorías',
    distance: 'Distancia',
    steps: 'Pasos',
    /** Al lado de los pasos. */
    cadence: 'Por minuto',
    watch: 'Reloj',
    sets: 'Tus series',
    why: 'El reloj cuenta desde que lo prendes. La app, desde tu primera serie.',
  },
  /** Una salida que solo midió el reloj. */
  offer: {
    title: {
      running: 'Tu reloj midió una carrera',
      caminata: 'Tu reloj midió una caminata',
      ciclismo: 'Tu reloj midió una salida en bici',
    },
    when: (day: string, from: string, to: string) => `${day}, de ${from} a ${to}`,
    add: 'Agregarla',
    skip: 'No agregar',
    added: { running: 'Carrera agregada', caminata: 'Caminata agregada', ciclismo: 'Salida agregada' },
    skipped: 'No se agregó',
    byWatch: 'según tu reloj',
  },
  leave: 'Desconectar',
  leaveAsk: '¿Desconectar tu reloj?',
  leaveKeeps: 'Lo que ya trajo.',
  leaveNote: 'La app deja de leerlo. El permiso sigue dado en Android hasta que lo quites en «Permisos en Android».',
  erase: 'Borrar lo que trajo el reloj',
  eraseAsk: '¿Borrar lo que trajo tu reloj?',
  eraseLoses: 'El pulso, las calorías, la distancia y los pasos que vinieron del reloj.',
  eraseKeeps: 'Tus series, tus salidas y lo que está en Samsung Health.',
  eraseNote: 'También se desconecta, para que no vuelva a traerlo. Las copias que ya guardaste no cambian.',
};
