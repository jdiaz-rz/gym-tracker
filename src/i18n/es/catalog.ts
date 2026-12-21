// Textos de la lista de ejercicios, la ficha y el ejercicio nuevo en español.
export const catalog = {
  list: {
    newExercise: 'Nuevo ejercicio',
    title: 'Ejercicios',
    search: 'Buscar (ej. jalón, predicador)',
    all: 'Todas',
    variants: (n: number) => (n === 1 ? '1 variante' : `${n} variantes`),
    yours: ' · tuyo',
  },
  sheet: {
    main: (muscle: string) => `Principal: ${muscle}`,
    also: (muscles: string) => ` · También: ${muscles}`,
    variant: 'Variante',
    addVariant: '+ Agregar variante (otra máquina, polea…)',
    isDefault: 'por defecto',
    defaultVariant: 'Variante por defecto',
    makeDefault: 'Usar como variante por defecto',
    machineUses: 'La máquina usa',
    minStep: 'Aumento mínimo',
    minStepA11y: 'Aumento mínimo de peso',
    uses: 'Se usan',
    twoDumbbells: '2 mancuernas',
    oneDumbbell: '1 mancuerna',
    name: 'Nombre',
    variantExample: 'Ej. Máquina inclinada 2',
    equipment: 'Equipo',
    unit: 'Unidad de la máquina',
    noSets: 'Aún no hay series con esta variante.',
    max: 'Máximo',
    last: 'Última vez',
  },
  remove: {
    button: 'Borrar ejercicio',
    confirm: (name: string) => `¿Borrar «${name}»?`,
    keepsHistory: (sets: number) =>
      `Tiene ${sets === 1 ? '1 serie anotada' : `${sets} series anotadas`}: sale de la lista de ejercicios, pero tus series, récords y metas se conservan en el historial.`,
    noHistory: 'No tiene series anotadas: se borra del todo.',
    inRoutines: (days: number) =>
      days === 1
        ? 'Está en 1 día de rutina; se quitará de él.'
        : `Está en ${days} días de rutina; se quitará de ellos.`,
    yes: 'Sí, borrar',
  },
  new: {
    example: 'Ej. Remo Gironda',
    muscle: 'Músculo principal',
    kind: 'Tipo',
    kindNote: 'Compuesto: mueve varias articulaciones (press, remo). Aislamiento: una sola (curl, extensión).',
    firstVariant: 'Primera variante',
    variantName: 'Nombre de la variante (opcional)',
    save: 'Guardar ejercicio',
  },
};
