// Perfil: peso corporal, objetivo y nivel.
export const profile = {
  title: 'Perfil',
  empty: 'Peso corporal, objetivo y nivel',
  weight: 'Peso corporal',
  weightToday: (unit: string) => `Tu peso de hoy (${unit})`,
  save: 'Anotar mi peso de hoy',
  fixToday: 'Corregir el peso de hoy',
  invalid: 'Escribe tu peso en números, por ejemplo 72,5. Revisa también si es kg o lb.',
  saved: (weight: string) => `Anotado: ${weight}.`,
  noWeights: 'Todavía no has anotado tu peso.',
  seeAll: (n: number) => `Ver los ${n}`,
  seeLess: 'Ver menos',
  remove: 'Borrar',
  removeA11y: (date: string) => `Borrar el peso del ${date}`,
  confirmRemove: (weight: string, date: string) => `¿Borrar ${weight} del ${date}?`,
  yesRemove: 'Sí, borrar',
  goal: 'Objetivo',
  goals: { fuerza: 'Fuerza', musculo: 'Ganar músculo', forma: 'Estar en forma' },
  level: 'Nivel',
  levels: { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' },
  usedInAi: 'Son opcionales. Se agregan a las instrucciones de «Crear con una IA». Toca el elegido para quitarlo.',
  privacy:
    'Todo es opcional y se guarda solo en este celular, en las copias que hagas y, si la tienes activada, en la copia de Google de tu Android. Puedes corregirlo o borrarlo cuando quieras.',
  deleteAll: 'Borrar mi perfil',
  confirmDelete:
    '¿Borrar tu objetivo, tu nivel y todo el historial de peso corporal? No se puede deshacer. Tus entrenamientos se conservan. Las copias que ya guardaste en un archivo no cambian: bórralas aparte si lo necesitas.',
  yesDelete: 'Sí, borrar mi perfil',
  deleted: 'Borraste tu perfil.',
  chartEdit: 'Anotar o corregir mi peso',
  moved: (total: string, body: string, added: string) =>
    `Moviste en total: ${total} (tu peso ${body} + lastre ${added})`,
  movedBody: (total: string) => `Moviste en total: ${total} (tu peso, sin lastre)`,
};
