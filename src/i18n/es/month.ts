// Textos del resumen del mes, en español.
const low = (name: string) => name.toLowerCase();

export const month = {
  open: (name: string) => `Resumen de ${low(name)}`,
  close: 'Cerrar el resumen',
  soFar: (year: number) => `${year}, hasta hoy`,
  days: (n: number): string => (n === 1 ? 'día entrenado' : 'días entrenados'),
  time: (h: number, m: number): string => (h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`),
  timeLabel: 'entrenando',
  kgLabel: 'movidos',
  nothingYet: 'Este mes todavía no tiene entrenos.',
  nothing: 'Ese mes no tiene entrenos.',
  versus: (name: string) => `Comparado con ${low(name)}`,
  sameDays: (day: number) =>
    day === 1 ? 'De los dos meses se cuenta solo el día 1.' : `Los dos meses hasta el día ${day}.`,
  noneBefore: (name: string) => `En ${low(name)} no hubo entrenos para comparar.`,
  tooNew: (date: string) =>
    `Empezaste a anotar el ${date}. La comparación sale cuando haya un mes completo antes de este.`,
  rows: { days: 'Días entrenados', sets: 'Series', minutes: 'Tiempo', kg: 'Kilos movidos', records: 'Récords' },
  was: (value: string) => `Antes ${value}`,
  more: (value: string) => `${value} más`,
  less: (value: string) => `${value} menos`,
  same: 'Igual',
  risen: 'Lo que más subió',
  records: (n: number): string =>
    n === 0 ? 'Sin récords este mes.' : n === 1 ? 'Hubo 1 récord en el mes.' : `Hubo ${n} récords en el mes.`,
  risenNote: (name: string) =>
    `Tu mejor serie del mes contra la de ${low(name)} o, si ese mes no lo hiciste, contra la primera vez de este.`,
  noRisen: 'Ningún ejercicio pasó su mejor serie de antes.',
  most: 'Músculos con más series',
  least: 'Con menos series',
  muscles: 'Series por músculo',
  howCounted: 'Dos series de apoyo cuentan como una, y los calentamientos no cuentan.',
  none: (names: string) => `Sin series: ${names}.`,
  outings: 'Salidas',
  offer: (name: string) => `Mira cómo te fue en ${low(name)}`,
  offerWhat: 'Tus días, tus récords y lo que más subió.',
  offerClose: 'Quitar este aviso',
};
