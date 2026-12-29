// Textos comunes en español: fechas, formatos y nombres fijos (zonas, músculos, equipo, estados).
import type { Zone, Muscle } from '@/domain/anatomy';
import type { CalendarMark } from '@/domain/calendar';
import type { Equipment, ExerciseKind } from '@/domain/catalog';
import type { PresetSetting } from '@/domain/machine';
import type { Weekday } from '@/domain/routine';
import type { DayStatus } from '@/domain/week';

const days = (n: number) => (n === 1 ? '1 día' : `${n} días`);

export const common = {
  /** Para fechas con Intl (toLocaleDateString). */
  locale: 'es-CO',
  /** Separador decimal al mostrar números ("62,5"). */
  decimal: ',',
  cancel: 'Cancelar',
  close: 'Cerrar',
  save: 'Guardar',
  leave: {
    title: 'Tienes cambios sin guardar',
    text: 'Si sales ahora, se pierden.',
    discard: 'Salir sin guardar',
    stay: 'Seguir editando',
    incomplete: 'Falta algo por llenar para poder guardar. Si sales ahora, se pierde.',
  },
  delete: 'Borrar',
  /** En las preguntas antes de borrar. */
  loses: 'Se borra:',
  keeps: 'Se conserva:',
  back: 'Volver',
  backTo: (screen: string) => `Volver a ${screen}`,
  done: 'Listo',
  /** "hoy", "ayer", "hace 5 días". */
  ago: (n: number) => (n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${days(n)}`),
  couldNot: (reason: string) => `No se pudo: ${reason}`,
  days,
  today: 'hoy',
  yesterday: 'ayer',
  tomorrow: 'mañana',
  /** "el martes": un día de esta semana dicho en una frase. */
  onWeekday: (day: string) => `el ${day.toLowerCase()}`,
  /** "al martes": a dónde pasa un día. */
  toWeekday: (day: string) => `al ${day.toLowerCase()}`,
  weekdays: {
    1: 'Lunes',
    2: 'Martes',
    3: 'Miércoles',
    4: 'Jueves',
    5: 'Viernes',
    6: 'Sábado',
    7: 'Domingo',
  } as Record<Weekday, string>,
  /** Abreviados, para botones pequeños. */
  weekdaysShort: { 1: 'Lun', 2: 'Mar', 3: 'Mié', 4: 'Jue', 5: 'Vie', 6: 'Sáb', 7: 'Dom' } as Record<Weekday, string>,
  /** Iniciales de lunes a domingo, para la cabecera del calendario. */
  weekdayInitials: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
  months: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
  monthsShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  failure: 'Al fallo',
  inReserve: (range: string) => `${range} en reserva`,
  reps: (range: string) => `${range} reps`,
  sets: (n: number) => (n === 1 ? '1 serie' : `${n} series`),
  countOf: (n: number, of: number) => `${n} de ${of}`,
  exercises: (n: number) => (n === 1 ? '1 ejercicio' : `${n} ejercicios`),
};

export const labels = {
  zones: {
    pecho: 'Pecho',
    espalda: 'Espalda',
    hombros: 'Hombros',
    brazos: 'Brazos',
    piernas: 'Piernas',
    core: 'Core',
  } as Record<Zone, string>,
  muscles: {
    pecho: 'Pecho',
    dorsal: 'Dorsal',
    espalda_media: 'Espalda media',
    trapecio: 'Trapecio',
    lumbar: 'Lumbar',
    deltoide_anterior: 'Hombro frontal',
    deltoide_lateral: 'Hombro lateral',
    deltoide_posterior: 'Hombro posterior',
    biceps: 'Bíceps',
    triceps: 'Tríceps',
    antebrazo: 'Antebrazo',
    cuadriceps: 'Cuádriceps',
    isquios: 'Isquiotibiales',
    gluteo: 'Glúteo',
    aductores: 'Aductores',
    abductores: 'Abductores',
    pantorrilla: 'Pantorrilla',
    abdomen: 'Abdomen',
    oblicuos: 'Oblicuos',
  } as Record<Muscle, string>,
  equipment: {
    barra: 'Barra',
    barra_ez: 'Barra EZ',
    mancuernas: 'Mancuernas',
    maquina: 'Máquina',
    polea: 'Polea',
    smith: 'Máquina Smith',
    discos: 'Discos',
    peso_corporal: 'Peso corporal',
  } as Record<Equipment, string>,
  kind: { compuesto: 'compuesto', aislamiento: 'aislamiento' } as Record<ExerciseKind, string>,
  marks: {
    completo: 'Completo',
    en_parte: 'En parte',
    saltado: 'Saltado',
    descanso: 'Descanso',
    vacio: 'Sin datos',
  } as Record<CalendarMark, string>,
  trained: 'Entrenado',
  dayStatus: {
    pendiente: 'Pendiente',
    hecho: 'Hecho',
    en_parte: 'Hecho en parte',
    saltado: 'Saltado',
    sin_hacer: 'Sin hacer',
  } as Record<DayStatus, string>,
  machinePresets: {
    Asiento: 'Asiento',
    Respaldo: 'Respaldo',
    'Rodillo / almohadilla': 'Rodillo / almohadilla',
    'Altura de polea o soporte': 'Altura de polea o soporte',
  } as Record<PresetSetting, string>,
};

export const errors = {
  dayMissing: 'El día no existe.',
  routineInUse: 'No se puede borrar la rutina en uso.',
  weekdayTaken: 'Ese día de la semana ya tiene un día de rutina.',
  needName: 'Ponle un nombre al día.',
  needExercise: 'Agrega al menos un ejercicio.',
  notBackup: 'El archivo no es una copia de la app.',
  unreadable: 'El archivo no es una copia de la app (no se pudo leer).',
  newerBackup: 'La copia es de una versión más nueva de la app. Actualiza la app y vuelve a intentar.',
  unknownData: 'La copia está dañada: tiene datos que la app no reconoce.',
  badRows: 'La copia está dañada: tiene filas que no se pueden leer.',
  noCatalog: 'La copia está incompleta: no trae el catálogo de ejercicios.',
};

export const names = {
  newDay: 'Día nuevo',
  savedDay: 'Día guardado',
};
