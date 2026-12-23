// Discos por lado: la línea bajo cada serie, la ventana de la barra y su apartado de Ajustes.
export const plates = {
  perSide: (what: string) => `${what} por lado`,
  onlyBar: 'Solo la barra',
  lessThanBar: (bar: string) => `Menos que la barra (${bar})`,
  notExact: (near: string) => `No da exacto con tus discos: ${near}`,
  or: ' o ',
  bar: (weight: string) => `Barra de ${weight}`,
  change: 'Cambiar',
  ask: '¿Cuánto pesa esta barra? Dilo y verás qué discos poner',
  show: 'Ver qué discos poner por lado',
  title: '¿Cuánto pesa la barra?',
  weight: (unit: string) => `Peso de la barra en ${unit}`,
  hint: 'El peso que anotas debe incluir la barra. Si anotas solo los discos, pon 0.',
  saveKind: (kind: string) => `Guardar para todas: ${kind}`,
  saveOne: 'Solo en este ejercicio',
  hide: 'No mostrar discos aquí',
  settings: {
    bars: 'Lo que pesa cada barra',
    unknown: 'No sé',
    barsHint: 'Si dejas una vacía, te la pregunto al hacer un ejercicio con ella.',
    plate: (weight: string) => `Disco de ${weight}`,
    plates: 'Discos que hay en tu gimnasio',
    platesHint: 'Quita los que no haya: la cuenta usa solo los marcados.',
    detail: (bar: string | null, count: number) =>
      `${bar ? `Barra de ${bar}, ` : ''}${count} ${count === 1 ? 'disco' : 'discos'}`,
  },
};
