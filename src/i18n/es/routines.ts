// Textos de Mis rutinas, Editar rutina y Días guardados en español.
export const routines = {
  list: {
    fromMonday: (day: number, name: string) => `Desde el lunes ${day} usarás «${name}».`,
    untilThen: 'Esta semana sigues con la de ahora.',
    dontChange: 'No cambiar',
    keepCurrent: 'Sigues con tu rutina de ahora.',
    active: 'Activa',
    fromNextMonday: (day: number) => `Desde el lunes ${day}`,
    noDays: 'Sin días todavía',
    use: 'Usar esta',
    edit: 'Editar',
    copy: 'Copiar',
    delete: 'Borrar',
    copyOf: (name: string) => `Copia de ${name}`,
    created: (name: string) => `Creaste «${name}».`,
    when: '¿Desde cuándo?',
    onNextMonday: 'Próximo lunes',
    onToday: 'Hoy',
    thisWeek: 'Esta semana',
    theNext: 'La próxima',
    theOneNow: 'La de ahora',
    theNewOne: 'La nueva',
    mondayNote: (day: number) => `Esta semana sigue con tu rutina de ahora y el lunes ${day} cambia sola.`,
    todayNote: 'Empiezas hoy. Los días de esta semana que ya pasaron quedan como saltados.',
    useMonday: (day: number) => `Usar desde el lunes ${day}`,
    useToday: 'Usar desde hoy',
    nextMonday: 'Desde el próximo lunes',
    nowUsing: (name: string) => `Ahora usas «${name}».`,
    confirmDelete: (name: string) => `¿Borrar «${name}»?`,
    loses: 'la rutina con sus días.',
    keeps: 'tu historial, tus récords y tus metas.',
    yesDelete: 'Sí, borrar',
    deleted: (name: string) => `Borraste «${name}».`,
    newRoutine: 'Nueva rutina',
    newTitle: 'Nueva rutina',
    empty: 'Vacía',
    defaultName: 'Rutina nueva',
    whichCopy: '¿Cuál copias?',
    copyNote: 'Queda como «Copia de…» y la cambias sin tocar el original.',
    copyMine: 'Copia de una de mis rutinas',
    copyExample: 'Copiar una rutina de ejemplo',
  },
  examples: {
    title: 'Copiar un ejemplo',
    text: 'Toca una para ver sus días. Al copiarla queda en Mis rutinas y la cambias como quieras.',
    copy: 'Copiar esta rutina',
  },
  cycle: {
    youAreIn: (n: number, of: number) => `Hoy vas en el día ${n} de ${of}. Al terminar, vuelve al 1.`,
    youRest: (n: number, of: number) => `Hoy descansas. Después sigue el día ${n} de ${of}.`,
    rests: (n: number) => (n === 1 ? 'Descanso' : `${n} descansos`),
    modeTitle: 'Los días van',
    weekly: 'Por día de la semana',
    cycle: 'En orden (ciclo)',
    weeklyNote: 'Cada día de la rutina tiene su día de la semana.',
    dayN: (n: number) => `Día ${n}`,
    restLabel: 'Días de descanso después',
    cycleNote:
      'Los días van uno tras otro, sin importar la fecha. Si un día no vas, te sigue tocando hasta que lo hagas o lo saltes.',
    tapNote: 'Toca un día para editar sus ejercicios. Para moverlo, mantenlo presionado y arrástralo.',
    tooManyDays: 'Para pasar a días de la semana, la rutina puede tener como mucho 7 días.',
    restAfter: (n: number) =>
      n === 0 ? 'Sin descanso después' : n === 1 ? '1 día de descanso después' : `${n} días de descanso después`,
    lessRest: 'Un día de descanso menos',
    moreRest: 'Un día de descanso más',
    up: 'Subir',
    down: 'Bajar',
    addDay: 'Agregar día',
    dueSince: (when: string) => `Te tocaba ${when}`,
    dueText: (name: string) => `Tu rutina va en orden: ${name} te sigue tocando hasta que lo hagas o lo saltes.`,
    skipDay: (name: string) => `Saltar ${name}`,
    isDue: 'Es el que te toca',
    nextIs: (rest: number) =>
      rest === 0
        ? 'Después sigue'
        : rest === 1
          ? 'Después sigue un día de descanso, y luego'
          : `Después siguen ${rest} días de descanso, y luego`,
    nextDay: (name: string, n: number) => `${name} (día ${n}).`,
    dayOf: (n: number, of: number) => `Día ${n} de ${of}`,
    doToday: (name: string) => `Hacer ${name} hoy`,
    keepGoing: (name: string) => `Seguir con ${name}`,
    skipped: (name: string) => `Saltaste ${name}.`,
    restCount: (n: number, of: number) => `Descanso ${n} de ${of}`,
    after: 'Después',
    trainAnyway: (name: string) => `Entrenar igual: ${name}`,
    changeTitle: '¿Qué día haces hoy?',
    changeNote: 'El ciclo sigue desde el día que hagas.',
    thisWeek: 'Esta semana',
    nothingYet: 'Todavía no entrenas esta semana.',
    upcoming: 'Lo que sigue',
    today: 'Hoy',
    rest: 'Descanso',
    inOrder: 'En orden (ciclo)',
  },
  deload: {
    intro: 'Una semana más suave para recuperarte. La puedes terminar cuando quieras.',
    title: 'Semana de descarga',
    titleCycle: 'Descarga: una vuelta del ciclo',
    what: 'Mitad de las series y sin llegar al fallo.',
    whatLighter: 'Mitad de las series, un 10 % menos de peso y sin llegar al fallo.',
    until: (when: string) => `Hasta ${when}.`,
    end: 'Terminar la descarga',
    ended: 'Terminaste la descarga.',
    start: 'Hacer una descarga ahora',
    startNote:
      'Una semana más suave para recuperarte: mitad de las series y sin llegar al fallo. La puedes terminar cuando quieras.',
    every: 'Cada cuánto toca sola',
    never: 'Nunca, solo cuando la pidas',
    weeksUnit: 'semanas',
    weeks: (n: number) => `Cada ${n} semanas`,
    everyNote:
      'Cuenta desde la última descarga, aunque la hayas pedido tú o terminado antes. Empieza el lunes y dura la semana; con una rutina en ciclo, empieza ese día y dura una vuelta.',
    how: 'Cómo es',
    series: 'Menos series',
    seriesWeight: 'Menos series y menos peso',
    seriesHint: 'La mitad, con el mismo peso y sin llegar al fallo.',
    seriesWeightHint: 'Además, un 10 % menos, para cuando llegas muy cansado.',
    howNote: 'Lo que hagas en descarga no cuenta para la sugerencia de peso.',
    inWeek: 'Para hacer una ahora, ve a Semana',
    detailNever: 'Solo cuando la pidas',
  },
  rotation: {
    title: 'Turnar rutinas',
    intro: 'Tu rutina activa va primero y las demás siguen en orden. Cambia sola, siempre un lunes.',
    needTwo: 'Necesitas al menos dos rutinas para turnarlas.',
    start: 'Turnar rutinas',
    activeFirst: 'Tu rutina activa va primero y sigue esta semana. Las demás van en el orden en que las agregues.',
    weeks: 'Semanas seguidas',
    weeksCount: (n: number) => (n === 1 ? '1 semana' : `${n} semanas`),
    add: 'Agregar al turno',
    remove: 'Quitar',
    save: 'Guardar turno',
    saved: 'Listo: las rutinas se turnan solas cada lunes.',
    edit: 'Cambiar turno',
    stop: 'Apagar turno',
    stopped: 'Apagaste el turno: sigues con tu rutina de ahora.',
    now: 'Esta semana',
    from: (day: number) => `Desde el lunes ${day}`,
    thisWeek: (name: string) => `Esta semana: ${name}`,
    next: (name: string, day: number) => `Próxima: ${name}, desde el lunes ${day}`,
    repeat: 'Repetir esta rutina la próxima semana',
    repeating: (name: string) => `La próxima semana repites ${name}.`,
    undoRepeat: 'No repetir',
    stopsRotation: 'Elegir una rutina a mano apaga el turno de rutinas.',
  },
  ai: {
    menu: 'Crear con una IA',
    step1:
      'Copia las instrucciones y pégalas en la IA que uses (ChatGPT, Claude, Gemini…). Puedes darle tu rutina escrita o en foto, o pedirle que te arme una.',
    share: 'Copiar instrucciones',
    copied: 'Instrucciones copiadas. Pégalas en la IA.',
    shareFailed: 'No se pudo copiar. Mantén presionado el texto de abajo para copiarlo.',
    showPrompt: 'Ver las instrucciones',
    hidePrompt: 'Ocultar las instrucciones',
    step2: 'Pega aquí lo que te respondió la IA.',
    placeholder: 'RUTINA: …\nDÍA: Lunes | …\nPress de banca | 4 | 6-8 | 1-2 en reserva | 2 min',
    review: 'Revisar',
    nothing:
      'No encontré ningún día con ejercicios. Revisa que el texto tenga líneas "DÍA:" y una línea por ejercicio.',
    reviewTitle: 'Esto es lo que entendí',
    reviewNote: 'Revísalo antes de crear la rutina. Después la puedes editar como cualquier otra.',
    unknown: 'No está en la app',
    pick: 'Elegir de la lista',
    createIt: 'Crearlo',
    skip: 'Quitar',
    skipped: 'Quitado',
    pickTitle: (name: string) => `¿Cuál ejercicio es «${name}»?`,
    filled: (what: string) => `Faltaba ${what}: puse un valor normal.`,
    fields: { sets: 'series', reps: 'repeticiones', effort: 'esfuerzo', rest: 'descanso' },
    time: 'tiempo',
    movedMissing: 'No decía el día de la semana: lo puse en el primero libre.',
    movedTaken: 'Ese día de la semana ya estaba: lo puse en el siguiente libre.',
    superset: 'Biserie con el anterior',
    ignored: (n: number) => (n === 1 ? 'No entendí 1 línea:' : `No entendí ${n} líneas:`),
    create: 'Crear rutina',
    pendingUnknown: (n: number) =>
      n === 1
        ? 'Falta resolver 1 ejercicio (elígelo, créalo o quítalo).'
        : `Faltan resolver ${n} ejercicios (elígelos, créalos o quítalos).`,
    back: 'Pegar otro texto',
    prompt: (
      names: string[],
      goal: string | null,
      level: string | null,
      body: string | null,
      /** Los que se miden por tiempo. */
      timed: string[],
    ) => `Quiero pasar una rutina de gimnasio a mi app. Respóndeme SOLO con la rutina en este formato, sin tablas, sin explicaciones y sin nada antes ni después:

RUTINA: nombre de la rutina
DÍA: día de la semana | nombre del día
Ejercicio | series | repeticiones | esfuerzo | descanso | nota

Reglas:
- Una línea DÍA por cada día de entrenamiento (lunes a domingo). Los días que no aparecen son de descanso.
- Debajo de cada DÍA, una línea por ejercicio, en el orden en que se hacen.
- Repeticiones como rango, por ejemplo 8-12.${timed.length ? ` Estos se miden por tiempo, y ahí van los segundos, por ejemplo 30-60 s: ${timed.join('; ')}.` : ''}
- Esfuerzo: "al fallo" o "1-2 en reserva" (repeticiones que quedan sin hacer al terminar la serie).
- Descanso como un solo tiempo, no un rango, por ejemplo 2 min o 90 s.
- La nota es opcional (por ejemplo: con lastre).
- Si dos ejercicios van en biserie (seguidos sin descanso), empieza la línea del segundo con +.
- Usa solo nombres de esta lista, escritos igual. Si un ejercicio no está, escribe su nombre más común (van separados por punto y coma): ${names.join('; ')}.

Ejemplo:
RUTINA: Torso/Pierna
DÍA: Lunes | Torso
Press de banca | 4 | 6-8 | 1-2 en reserva | 2 min
Remo con barra | 4 | 6-8 | 1-2 en reserva | 2 min
Aperturas en máquina | 3 | 12-15 | al fallo | 90 s
+ Elevaciones laterales | 3 | 12-15 | al fallo | 90 s
DÍA: Martes | Pierna
Sentadilla | 4 | 6-8 | 1-2 en reserva | 3 min

Si te paso mi rutina (escrita o en una foto), pásala a este formato sin cambiar los ejercicios ni las cantidades. Si no te paso ninguna, créala para mí.${goal ? ` Mi objetivo: ${goal.toLowerCase()}.` : ''}${level ? ` Mi nivel: ${level.toLowerCase()}.` : ''}${body ? ` Ten en cuenta mis molestias e indicaciones (evita lo que las cargue): ${body}.` : ''} Antes de crearla pregúntame cuántos días a la semana puedo entrenar${goal ? '' : ', cuál es mi objetivo'}${level ? '' : ', cuál es mi nivel'} y qué máquinas o equipo tengo.`,
  },
  edit: {
    missing: 'Esta rutina no existe.',
    startsHow: (day: string) => `¿Cómo empieza el ${day.toLowerCase()}?`,
    empty: 'Vacío',
    copySaved: (name: string) => `Copia de ${name} (día guardado)`,
    options: (day: string) => `Opciones de ${day}`,
    copyTo: (name: string) => `¿A qué día copias ${name}?`,
    noFreeDays: 'No quedan días libres en la semana.',
    confirmRemove: (name: string) => `¿Quitar ${name} de la rutina?`,
    removeNote: 'Se quita desde ya. Tu historial se conserva.',
    yesRemove: 'Sí, quitar',
    whenGoes: (day: string) => `¿Desde cuándo va el ${day.toLowerCase()}?`,
    name: 'Nombre de la rutina',
    activeNote: 'Es tu rutina activa: los cambios se ven en Semana y en Hoy.',
    tapNote: 'Toca un día para editar sus ejercicios. Los días sin nada son de descanso.',
    emptyDay: 'Vacío: toca para agregar ejercicios',
    addDay: 'Agregar día',
    duplicate: 'Duplicar',
    remove: 'Quitar',
    saveAsDay: 'Guardar como día',
    savedAsDay: 'Quedó en Días guardados.',
  },
  saved: {
    title: 'Días guardados',
    intro:
      'Días sueltos que puedes hacer una semana en lugar del que toca (desde Hoy o Semana) o copiar a una rutina al agregarle un día.',
    empty: 'Vacío: agrégale ejercicios',
    confirmDelete: (name: string) => `¿Borrar «${name}»?`,
    loses: 'este día guardado.',
    keeps: 'tu historial.',
    add: 'Nuevo día guardado',
    newTitle: 'Nuevo día guardado',
    whichRoutine: '¿De qué rutina?',
    whichDay: (name: string) => `¿Qué día de «${name}»?`,
    copyFromRoutine: 'Copiar un día de una rutina',
    copied: (name: string) => `Copiaste «${name}» a tus días guardados.`,
  },
};
