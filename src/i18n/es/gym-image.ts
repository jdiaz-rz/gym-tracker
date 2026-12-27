// Textos de la imagen de un entreno o de un mes, en español.
const low = (name: string) => name.toLowerCase();

export const gymImage = {
  create: 'Crear imagen',
  missing: 'No hay series para hacer la imagen.',
  moved: 'Kilos movidos',
  records: (n: number): string => (n === 1 ? 'Récord' : 'Récords'),
  bestSets: 'Mejor serie de cada ejercicio',
  more: (n: number): string => (n === 1 ? 'y 1 más' : `y ${n} más`),
  rankUp: (rank: string, muscle: string) => `Nuevo rango: ${rank} en ${low(muscle)}`,
  firstRank: (rank: string, muscle: string) => `Primer rango: ${rank} en ${low(muscle)}`,
  body: 'Músculos',
  chips: {
    sets: 'Series',
    time: 'Tiempo',
    kg: 'Kilos movidos',
    records: 'Récords',
    rank: 'Rango nuevo',
    list: 'Todos los ejercicios',
  },
  note: 'Los récords y los ejercicios muestran tus pesos. Tu peso corporal y tus molestias nunca salen.',
};
