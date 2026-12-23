// Textos en español. Es el idioma de referencia: los demás deben tener las mismas claves (tipo Dict).
import { added } from './es/added';
import { assisted } from './es/assisted';
import { catalog } from './es/catalog';
import { common, errors, labels, names } from './es/common';
import { discomfort } from './es/discomfort';
import { gps } from './es/gps';
import { body3d } from './es/body3d';
import { ranks } from './es/ranks';
import { machine3d } from './es/machine3d';
import { plates } from './es/plates';
import { profile } from './es/profile';
import { progress } from './es/progress';
import { routines } from './es/routines';
import { session } from './es/session';
import { sports } from './es/sports';
import { today } from './es/today';
import { week } from './es/week';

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
  profile,
  discomfort,
  assisted,
  added,
  gps,
  body3d,
  ranks,
  machine3d,
  plates,
  sports,
  catalog,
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
    newExercise: 'Nuevo ejercicio',
    aiRoutine: 'Crear con una IA',
  },
  settings: {
    missing: 'Este apartado no existe.',
    sections: {
      perfil: 'Perfil',
      molestias: 'Molestias',
      idioma: 'Idioma',
      descanso: 'Descanso',
      sugerencia: 'Sugerencia de peso',
      'cambios-hoy': 'Cambios de hoy',
      calendario: 'Calendario',
      avisos: 'Avisos',
      descarga: 'Descarga',
      'maquinas-3d': 'Máquinas en 3D',
      discos: 'Barras y discos',
      copia: 'Copia de seguridad',
      'prueba-gps': 'Prueba del GPS',
    },
    detail: {
      machines3dBoth: 'En la ficha y en la hoja de series',
      machines3dOpen: 'Solo en la ficha',
      machines3dSheet: 'Solo en la hoja de series',
      machines3dTap: 'Solo al tocar',
      restAuto: 'Empieza solo al guardar una serie',
      restManual: 'Empieza al tocar «Descansar»',
      suggestPrefill: 'Pone el peso sugerido',
      suggestTip: 'Solo muestra el consejo',
      todayAsk: 'Pregunta si van a la rutina',
      todayOnly: 'Solo hoy, sin preguntar',
      calendarSimple: 'Solo entrenado y descanso',
      calendarAll: 'Todos los colores',
      alerts: 'Vibración y notificación del descanso',
      lastBackup: (ago: string) => `Última copia: ${ago}`,
      noBackup: 'Todavía no has hecho una copia',
    },
    language: {
      auto: (name: string) => `Automático (${name})`,
      hint: 'Automático usa el idioma del celular. Los nombres que escribiste tú no se traducen.',
    },
    rest: {
      normal: 'Descanso normal',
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
      title: 'Cuando toca subir o bajar',
      prefill: 'Poner el peso sugerido',
      tip: 'Solo mostrar el consejo',
      tipHint: 'Las series traen el peso de la vez anterior; el consejo tiene un botón «Usar».',
      prefillHint: 'Las series ya traen el peso sugerido; lo cambias con las flechas.',
    },
    today: {
      title: 'Al cambiar el entrenamiento de hoy',
      ask: 'Preguntar si va a la rutina',
      only: 'Solo hoy, sin preguntar',
      onlyHint: 'Los cambios quedan solo para hoy. En Editar hoy puedes pasarlos todos a tu rutina.',
      askHint: 'Tras cada cambio puedes tocar «También en mi rutina» para que quede así siempre.',
    },
    alerts: {
      intro:
        '10 segundos antes del final el celular vibra corto, y al terminar vibra largo. Con la app cerrada o el celular bloqueado llega una notificación.',
      web: 'En el navegador no hay avisos con la app cerrada; en el celular sí.',
      test: 'Probar aviso (llega en 10 s)',
      sent: 'Bloquea el celular ahora y espera el aviso.',
      denied: 'Las notificaciones están desactivadas. Actívalas en los ajustes del celular para esta app.',
      screenOn:
        'Para que la pantalla se encienda con el aviso, busca en los ajustes del celular «Activar pantalla» o «Encender pantalla con notificaciones» (el nombre cambia según la marca).',
    },
    calendar: {
      colors: 'Colores',
      all: 'Todos',
      simple: 'Solo entrenado y descanso',
      simpleHint: 'Los días hechos en parte cuentan como entrenados y los saltados como descanso.',
      allHint: 'Se distinguen los días completos, en parte, saltados y de descanso.',
      month: 'El mes en Progreso',
      big: 'Grande',
      small: 'Pequeño',
      monthHint: 'También lo cambias desde el mismo calendario.',
    },
  },
  backup: {
    onlyHere: (web: boolean) =>
      `Tus datos se guardan en este ${web ? 'navegador' : 'celular'}. Guarda una copia en Drive o en tu correo para no perderlos.`,
    export: 'Exportar copia',
    where: '¿Dónde la guardas?',
    onDevice: 'En el celular',
    onDeviceIn: (folder: string) => `En el celular (${folder})`,
    share: 'Compartir (Drive, correo…)',
    folderHint: 'Si pierdes el celular, solo te salva la copia de Drive o del correo.',
    firstTime: 'La primera vez elige Documentos y toca «Usar esta carpeta» y «Permitir».',
    changeFolder: 'Cambiar carpeta',
    import: 'Importar una copia',
    downloaded: (name: string) => `Se descargó ${name}. Súbela a Drive o a tu correo.`,
    savedIn: (folder: string, file: string) => `Guardada en ${folder}: ${file}.`,
    ready: 'Copia lista. Guárdala en Drive o en tu correo.',
    imported: 'Listo: ahora tienes los datos de la copia. Puedes deshacerlo abajo.',
    undone: 'Listo: volviste a tus datos de antes.',
    copyOf: (date: string) => `Copia del ${date}`,
    summary: (sets: number, sessions: number) =>
      `${sets} ${sets === 1 ? 'serie' : 'series'} en ${sessions} ${sessions === 1 ? 'sesión' : 'sesiones'}`,
    lastSession: (date: string) => ` (la última el ${date})`,
    goals: (n: number) => ` · ${n} ${n === 1 ? 'meta' : 'metas'}`,
    photos: (n: number) => ` · ${n} ${n === 1 ? 'foto' : 'fotos'}`,
    outings: (n: number) => ` · ${n} ${n === 1 ? 'salida' : 'salidas'}`,
    replacesAll: (web: boolean) => `Reemplaza todo lo de este ${web ? 'navegador' : 'celular'}. Puedes deshacerlo.`,
    replace: 'Reemplazar mis datos',
    undoAgain: 'Toca otra vez para deshacer',
    undo: (date: string) => `Deshacer importación (${date})`,
    reminderTitle: 'Haz una copia de tus datos',
    reminderLast: (ago: string) => `Tu última copia fue ${ago} y anotaste más cosas después.`,
    reminderNone: 'Todavía no tienes ninguna copia de lo que has anotado.',
    reminderWhy: 'Si pierdes el celular o se borra la app, la copia te las devuelve.',
    reminderDo: 'Hacer copia',
    reminderDone: (file: string) => `Copia lista: ${file}. Guárdala fuera del celular (Drive, tu correo).`,
    folders: { Download: 'Descargas', Documents: 'Documentos' } as Record<string, string>,
    chosenFolder: 'la carpeta elegida',
    noShare: 'Este celular no permite compartir archivos.',
    shareTitle: 'Guardar la copia',
    cantRead: 'no se pudo leer el archivo. Guárdalo primero en el celular (Descargas) y elígelo desde ahí.',
    noCamera: 'la app no tiene permiso para usar la cámara. Dáselo en los ajustes del celular.',
    photoFailed: 'no se pudo preparar la foto.',
    notNow: 'Ahora no',
  },
};

export type Dict = typeof es;
