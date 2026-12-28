// Textos de la campana y la pantalla de avisos, en español.
export const notices = {
  title: 'Avisos',
  open: (fresh: number): string =>
    fresh === 0 ? 'Avisos' : fresh === 1 ? 'Avisos, 1 nuevo' : `Avisos, ${fresh} nuevos`,
  fresh: (n: number): string => (n === 1 ? '1 nuevo' : `${n} nuevos`),
  data: 'Tus datos',
  none: 'No hay avisos',
  noneText: 'Aquí sale lo que quede pendiente en cualquier deporte.',
};
