// Textos en español. Es el idioma de referencia: los demás deben tener las mismas claves (tipo Dict).
import { added } from './es/added';
import { assisted } from './es/assisted';
import { calories } from './es/calories';
import { catalog } from './es/catalog';
import { ease } from './es/ease';
import { common, errors, labels, names } from './es/common';
import { discomfort } from './es/discomfort';
import { image } from './es/image';
import { record } from './es/record';
import { autoBackup } from './es/auto-backup';
import { body3d } from './es/body3d';
import { ranks } from './es/ranks';
import { machine3d } from './es/machine3d';
import { gymImage } from './es/gym-image';
import { month } from './es/month';
import { drops } from './es/drops';
import { allSports } from './es/all-sports';
import { plateau } from './es/plateau';
import { widget } from './es/widget';
import { plates } from './es/plates';
import { profile } from './es/profile';
import { progress } from './es/progress';
import { routines } from './es/routines';
import { session } from './es/session';
import { plan } from './es/plan';
import { sports } from './es/sports';
import { summary } from './es/summary';
import { today } from './es/today';
import { week } from './es/week';
import { welcome } from './es/welcome';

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
  calories,
  added,
  image,
  record,
  body3d,
  ranks,
  machine3d,
  gymImage,
  month,
  drops,
  widget,
  allSports,
  plateau,
  autoBackup,
  plates,
  plan,
  sports,
  summary,
  catalog,
  ease,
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
      descanso: 'Descanso y avisos',
      descarga: 'Descarga',
      discos: 'Barras y discos',
    },
    theme: {
      title: 'Apariencia',
      names: { auto: 'Automático', claro: 'Claro', oscuro: 'Oscuro' },
      hint: 'Automático usa el tema de tu celular.',
    },
    groups: {
      training: 'Entrenamiento',
      calendar: 'Calendario',
      machines3d: 'Ejercicios en 3D',
      language: 'Idioma',
      backup: 'Copia de seguridad',
    },
    detail: {
      restAuto: (time: string) => `${time}, empieza solo al guardar una serie`,
      restManual: (time: string) => `${time}, empieza al tocar «Descansar»`,
      lastBackup: (ago: string) => `Última copia: ${ago}`,
      noBackup: 'Todavía no has hecho una copia',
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
      on: 'Tus series ya salen con ese peso; lo puedes cambiar.',
      off: 'Tus series salen con el peso de la vez anterior y el consejo va aparte.',
    },
    today: {
      title: 'Preguntar si un cambio de hoy va a la rutina',
      on: 'Si tocas «También en mi rutina», queda así siempre.',
      off: 'Los cambios valen solo para hoy. En Editar hoy los puedes pasar a tu rutina.',
    },
    alerts: {
      title: 'Avisos',
      short: 'Vibra corto',
      shortHint: '10 segundos antes del final',
      long: 'Vibra largo',
      longHint: 'Al terminar',
      notice: 'Llega una notificación',
      noticeHint: 'Con la app cerrada o el celular bloqueado',
      web: 'En el navegador no hay avisos con la app cerrada; en el celular sí.',
      test: 'Probar aviso (llega en 10 s)',
      sent: 'Bloquea el celular ahora y espera el aviso.',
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
    lastSession: (date: string) => `La última sesión es del ${date}.`,
    yours: 'Lo que tienes',
    theCopy: 'La copia',
    counts: {
      sets: (n: number): string => (n === 1 ? 'serie' : 'series'),
      sessions: (n: number): string => (n === 1 ? 'sesión' : 'sesiones'),
      goals: (n: number): string => (n === 1 ? 'meta' : 'metas'),
      photos: (n: number): string => (n === 1 ? 'foto' : 'fotos'),
      outings: (n: number): string => (n === 1 ? 'salida' : 'salidas'),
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
    reminderKeep: 'Guárdala fuera del celular: en Drive o en tu correo.',
    reminderAgain: (day: string) => `Te lo recuerdo el ${day.toLowerCase()}.`,
    close: 'Cerrar',
    folders: { Download: 'Descargas', Documents: 'Documentos' } as Record<string, string>,
    chosenFolder: 'la carpeta elegida',
    noShare: 'Este celular no permite compartir archivos.',
    shareTitle: 'Guardar la copia',
    cantRead: 'no se pudo leer el archivo. Guárdalo primero en el celular (Descargas) y elígelo desde ahí.',
    noCamera: 'la app no tiene permiso para usar la cámara. Actívalo en los ajustes del celular.',
    photoFailed: 'no se pudo preparar la foto.',
    notNow: 'Ahora no',
  },
};

export type Dict = typeof es;
