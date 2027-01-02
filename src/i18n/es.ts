// Textos en español. Es el idioma de referencia: los demás deben tener las mismas claves (tipo Dict).
import { added } from './es/added';
import { assisted } from './es/assisted';
import { bodyLog } from './es/bodyLog';
import { calories } from './es/calories';
import { catalog } from './es/catalog';
import { busy } from './es/busy';
import { ease } from './es/ease';
import { common, errors, labels, names } from './es/common';
import { discomfort } from './es/discomfort';
import { image } from './es/image';
import { failed } from './es/failed';
import { record } from './es/record';
import { routeFile } from './es/route-file';
import { account } from './es/account';
import { autoBackup } from './es/auto-backup';
import { backupLock } from './es/backup-lock';
import { watch } from './es/watch';
import { body3d } from './es/body3d';
import { ranks } from './es/ranks';
import { intervals } from './es/intervals';
import { machine3d } from './es/machine3d';
import { gymImage } from './es/gym-image';
import { month } from './es/month';
import { year } from './es/year';
import { drops } from './es/drops';
import { allSports } from './es/all-sports';
import { news } from './es/news';
import { notes } from './es/notes';
import { notices } from './es/notices';
import { plateau } from './es/plateau';
import { widget } from './es/widget';
import { plates } from './es/plates';
import { privacy } from './es/privacy';
import { problem } from './es/problem';
import { profile } from './es/profile';
import { progress } from './es/progress';
import { routines } from './es/routines';
import { session } from './es/session';
import { plan } from './es/plan';
import { short } from './es/short';
import { level } from './es/level';
import { achievements, streak } from './es/streak';
import { sports } from './es/sports';
import { summary } from './es/summary';
import { terms } from './es/terms';
import { today } from './es/today';
import { week } from './es/week';
import { welcome } from './es/welcome';
import { IPHONE } from './device';

/** Dónde guardar una copia por fuera del celular. */
const ONLINE = IPHONE ? 'iCloud' : 'Drive';

export const es = {
  common,
  labels,
  errors,
  names,
  today,
  session,
  week,
  routines,
  progress,
  privacy,
  problem,
  terms,
  profile,
  discomfort,
  assisted,
  calories,
  added,
  image,
  record,
  routeFile,
  body3d,
  ranks,
  machine3d,
  gymImage,
  intervals,
  bodyLog,
  month,
  year,
  drops,
  widget,
  allSports,
  plateau,
  failed,
  account,
  autoBackup,
  backupLock,
  watch,
  plates,
  plan,
  sports,
  summary,
  catalog,
  ease,
  busy,
  news,
  notes,
  notices,
  short,
  streak,
  level,
  achievements,
  welcome,
  dayEdit: {
    swapNoWeekday: (name: string) => `${name} queda sin día de la semana.`,
    swapTo: (name: string, to: string) => `${name} pasa ${to}.`,
  },
  tabs: { today: 'Hoy', week: 'Semana', routines: 'Rutinas', progress: 'Progreso', exercises: 'Ejercicios' },
  titles: {
    indication: 'Nueva indicación',
    settings: 'Ajustes',
    changeDay: 'Cambiar día',
    editToday: 'Editar hoy',
    editDay: 'Editar día',
    editRoutine: 'Editar rutina',
    myRoutines: 'Mis rutinas',
    useSavedDay: 'Hacer un día guardado',
    calendar: 'Calendario',
    goal: 'Meta',
    drawing: 'Dibujo en 3D',
    newExercise: 'Nuevo ejercicio',
    aiRoutine: 'Crear con una IA',
  },
  settings: {
    missing: 'Este apartado no existe.',
    sections: {
      perfil: 'Perfil',
      molestias: 'Molestias',
      descanso: 'Descanso',
      avisos: 'Avisos',
      descarga: 'Descarga',
      discos: 'Barras y discos',
      reloj: 'Tu reloj',
      cuerpo: 'Medidas y fotos',
      datos: 'Tus datos',
      cuenta: 'Cuenta',
    },
    theme: {
      title: 'Apariencia',
      names: { auto: 'Automático', claro: 'Claro', oscuro: 'Oscuro' },
      hint: 'Automático usa el tema de tu celular.',
    },
    groups: {
      training: 'Entrenamiento',
      alerts: 'Avisos y reloj',
      advance: 'Tu avance',
      look: 'Cómo se ve la app',
      data: 'Tus datos',
      help: 'Ayuda',
      calendar: 'Calendario',
      machines3d: 'Ejercicios en 3D',
      language: 'Idioma',
      backup: 'Copia de seguridad',
    },
    /** Cómo está cada cosa, a la derecha de su renglón. */
    state: { yes: 'Sí', some: 'En parte', no: 'No', noBackup: 'Falta' },
    detail: {
      restAuto: 'Empieza solo al guardar una serie',
      restManual: 'Empieza al tocar «Descansar»',
    },
    language: {
      auto: 'Automático',
      hint: 'Automático usa el idioma del celular. Los nombres que escribiste tú no se traducen.',
    },
    rest: {
      normal: 'Descanso normal',
      less: 'Quitar 15 segundos',
      more: 'Sumar 15 segundos',
      normalHint: 'Vale para todos los ejercicios que no tengan un tiempo propio.',
      when: '¿Cuándo empieza?',
      auto: 'Automático',
      manual: 'Manual',
      autoHint: 'Empieza solo al guardar una serie. El botón «Descansar» sigue junto a tus series.',
      manualHint: 'Empieza cuando tocas «Descansar», junto a tus series.',
      perExercise:
        'Para darle un tiempo propio a un ejercicio, edita su día en Mis rutinas. En la hoja de series, − y + lo cambian solo hoy.',
    },
    suggest: {
      title: 'Poner el peso sugerido',
      on: 'Las series ya lo traen; lo puedes cambiar.',
      off: 'Tus series salen con el peso de la vez anterior y el consejo va aparte.',
    },
    today: {
      title: 'Preguntar si un cambio de hoy va a la rutina',
      on: 'Si tocas «También en mi rutina», queda así siempre.',
      off: 'Los cambios valen solo para hoy. En Editar hoy los puedes pasar a tu rutina.',
    },
    alerts: {
      row: 'Avisos y widget',
      detail: 'Descanso, salidas y pantalla de inicio',
      now: 'ahora',
      looks: 'Así se ve un aviso.',
      /** El ejemplo de arriba. */
      sample: { exerciseName: 'Press de pecho', set: 3, of: 3, load: '60 kg', reps: 'de 8 a 10 reps' },
      groups: {
        rest: 'Descanso',
        outings: 'Salidas',
        reminders: 'Recordatorios',
        inside: 'Dentro de la app',
        home: 'Pantalla de inicio',
      },
      widget: 'Poner un widget',
      widgetHint: 'Lo que toca hoy, sin abrir la app',
      /** En iPhone una app no puede ponerlo. */
      widgetByHand:
        'Hay un widget con lo que toca hoy: mantén presionada la pantalla de inicio, toca «Editar», luego «Añadir widget», y busca Fortka.',
      warn: '10 segundos antes',
      warnHint: 'Para que te alistes.',
      end: 'Cuando se acaba',
      endHint: IPHONE ? 'Suena, o vibra si el celular está en silencio.' : 'Vibra aunque esté en silencio.',
      live: 'La cuenta en la pantalla bloqueada',
      liveHint: IPHONE ? 'Y en la isla, si tu iPhone la tiene.' : 'Se ve sin desbloquear el celular.',
      split: 'Cada kilómetro',
      splitHint: IPHONE
        ? 'Te dice cuánto tardaste. En bici, cada 5 km.'
        : 'Vibra y dice cuánto tardaste. En bici, cada 5 km.',
      voice: 'Decirlo en voz alta',
      voiceHint: IPHONE
        ? 'La música baja mientras habla. Se oye aunque el celular esté en silencio.'
        : 'La música baja mientras habla.',
      arrive: 'Al llegar a lo de hoy',
      arriveHint: 'Cuando completas lo que tocaba en tu plan.',
      reminderHint: 'Los días que toca salida',
      reminderOff: 'No',
      month: 'Resumen del mes y del año',
      monthHint: 'Un aviso en la campana los primeros días del mes y, en enero, el del año.',
      offTitle: 'Los avisos están apagados',
      offText: IPHONE
        ? 'Tu celular no deja que Fortka te avise. Solo vibrará con la app abierta.'
        : 'Tu celular no deja que Fortka te avise. El descanso igual vibra, pero no verás nada en la pantalla bloqueada.',
      allow: 'Permitir avisos',
      web: 'En el navegador no hay avisos con la app cerrada; en el celular sí.',
      test: 'Probar un aviso',
      sent: 'Llega en 10 segundos. Bloquea el celular y espera.',
      denied: 'Las notificaciones están desactivadas. Actívalas en los ajustes del celular para esta app.',
      screenOn:
        'Para que la pantalla se encienda con el aviso, busca en los ajustes del celular «Activar pantalla» o «Encender pantalla con notificaciones» (el nombre cambia según la marca).',
    },
    calendar: {
      simple: 'Solo entrenado y descanso',
      simpleOn: 'Los días en parte cuentan como entrenados y los saltados como descanso.',
      simpleOff: 'Se distinguen los completos, en parte, saltados y de descanso.',
      small: 'Mes pequeño en Progreso',
      smallHint: 'También lo cambias desde el calendario.',
    },
  },
  backup: {
    row: 'Automática, con contraseña o a mano',
    none: 'No tienes ninguna copia',
    noneWhy: 'Si pierdes el celular, pierdes todo lo que anotaste.',
    lastIn: (place: string) => `La última, en «${place}»`,
    lastByHand: 'La última que se hizo',
    here: (ago: string | null) =>
      `Está en este mismo celular. Guarda otra por fuera: ${ago ? `la última fue ${ago}` : 'todavía no tienes ninguna'}.`,
    send: `Mandar a ${ONLINE} o al correo`,
    byHand: 'A mano',
    exportHint: `A ${ONLINE}, al correo o al celular`,
    importHint: 'La compara con lo que tienes antes de cambiar algo',
    cloud: 'Copia en la nube',
    cloudHint: 'Entra con tu cuenta y vuelve en otro celular',
    export: 'Exportar una copia',
    where: '¿Dónde la guardas?',
    onDevice: 'En el celular',
    onDeviceIn: (folder: string) => `En el celular (${folder})`,
    share: `Compartir (${ONLINE}, correo…)`,
    folderHint: `Si pierdes el celular, solo te salva la copia de ${ONLINE} o del correo.`,
    firstTime: 'La primera vez elige Documentos y toca «Usar esta carpeta» y «Permitir».',
    changeFolder: 'Cambiar carpeta',
    import: 'Importar una copia',
    downloaded: (name: string) => `Se descargó ${name}. Súbela a ${ONLINE} o a tu correo.`,
    savedIn: (folder: string, file: string) => `Guardada en ${folder}: ${file}.`,
    ready: `Copia lista. Guárdala en ${ONLINE} o en tu correo.`,
    imported: 'Listo: ahora tienes los datos de la copia. Puedes deshacerlo abajo.',
    undone: 'Listo: volviste a tus datos de antes.',
    copyOf: (date: string) => `Copia del ${date}`,
    lastSession: (date: string) => `La última sesión es del ${date}.`,
    yours: 'Lo que tienes',
    theCopy: 'La copia',
    counts: {
      sets: (n: number): string => (n === 1 ? 'serie' : 'series'),
      sessions: (n: number): string => (n === 1 ? 'sesión' : 'sesiones'),
      goals: (n: number): string => (n === 1 ? 'meta' : 'metas'),
      photos: (n: number): string => (n === 1 ? 'foto de máquina' : 'fotos de máquina'),
      outings: (n: number): string => (n === 1 ? 'salida' : 'salidas'),
      measures: (n: number): string => (n === 1 ? 'medida' : 'medidas'),
    },
    replacesAll: (web: boolean) => `Reemplaza todo lo de este ${web ? 'navegador' : 'celular'}. Puedes deshacerlo.`,
    replace: 'Reemplazar mis datos',
    undoAgain: 'Toca otra vez para deshacer',
    undo: (date: string) => `Deshacer importación (${date})`,
    reminderTitle: 'Haz una copia de tus datos',
    reminderLast: (ago: string) => `La última fue ${ago} y desde entonces anotaste más cosas.`,
    reminderNone: 'Todavía no tienes ninguna copia de lo que has anotado.',
    reminderWhy: 'Si pierdes el celular o se borra la app, la copia te las devuelve.',
    reminderDo: 'Hacer copia',
    reminderDone: 'Copia lista',
    reminderKeep: `Guárdala fuera del celular: en ${ONLINE} o en tu correo.`,
    reminderAgain: (day: string) => `Te lo recuerdo el ${day.toLowerCase()}.`,
    close: 'Cerrar',
    folders: { Download: 'Descargas', Documents: 'Documentos' } as Record<string, string>,
    chosenFolder: 'la carpeta elegida',
    noShare: 'Este celular no permite compartir archivos.',
    shareTitle: 'Guardar la copia',
    cantRead: `no se pudo leer el archivo. Guárdalo primero en el celular (${IPHONE ? 'Archivos' : 'Descargas'}) y elígelo desde ahí.`,
    noCamera: 'la app no tiene permiso para usar la cámara. Actívalo en los ajustes del celular.',
    photoFailed: 'no se pudo preparar la foto.',
    notNow: 'Ahora no',
  },
};

export type Dict = typeof es;
