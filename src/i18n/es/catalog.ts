// Textos de la lista de ejercicios, la ficha y el ejercicio nuevo en español.
export const catalog = {
  list: {
    newExercise: 'Nuevo ejercicio',
    title: 'Ejercicios',
    search: 'Buscar (ej. jalón, predicador)',
    all: 'Todas',
    variants: (n: number) => (n === 1 ? '1 variante' : `${n} variantes`),
    yours: ', tuyo',
    clearMuscle: (muscle: string) => `Quitar ${muscle} y ver todos`,
  },
  sheet: {
    main: (muscle: string) => `Principal: ${muscle}`,
    also: (muscles: string) => `También: ${muscles}`,
    yours: 'Lo creaste tú',
    addVariant: 'Agregar variante (otra máquina, polea…)',
    addVariantTitle: 'Agregar variante',
    isDefault: 'Por defecto',
    other: 'Otra variante',
    defaultVariant: 'Variante por defecto',
    makeDefault: 'Usar como variante por defecto',
    machineUses: 'La máquina usa',
    weightIn: 'El peso está en',
    minStep: 'Aumento mínimo',
    minStepA11y: 'Aumento mínimo de peso',
    lowerStep: 'Bajar el aumento',
    raiseStep: 'Subir el aumento',
    uses: 'Se usan',
    twoDumbbells: '2 mancuernas',
    oneDumbbell: '1 mancuerna',
    name: 'Nombre',
    variantExample: 'Ej. Máquina inclinada 2',
    equipment: 'Equipo',
    unit: 'Unidad de la máquina',
    noSets: 'Aún no hay series con esta variante.',
    last: 'Última vez',
  },
  rename: {
    exercise: 'Nombre del ejercicio',
    variant: 'Nombre de la variante',
    change: 'Cambiar nombre',
    exerciseA11y: 'Cambiar el nombre del ejercicio',
    variantA11y: 'Cambiar el nombre de la variante',
    useOriginal: (name: string) => `Volver a «${name}»`,
    taken: 'Ya hay otro con ese nombre.',
    nowHelps:
      'Con «asistida» en el nombre, la app cuenta el peso como ayuda: menos peso es mejor. Tus récords de esta variante se cuentan así.',
    noLongerHelps:
      'Sin «asistida» en el nombre, la app deja de contar el peso como ayuda: más peso será mejor en tus récords de esta variante.',
  },
  removeVariant: {
    button: 'Borrar variante',
    noMore: 'Ya no la podrás elegir.',
    losesGoal: 'No tiene series anotadas: se borra del todo, con su meta.',
  },
  remove: {
    button: 'Borrar ejercicio',
    confirm: (name: string) => `¿Borrar «${name}»?`,
    loses: (days: number) =>
      days
        ? `el ejercicio de tu lista y de ${days === 1 ? '1 día' : `${days} días`} de rutina.`
        : 'el ejercicio de tu lista.',
    keepsHistory: (sets: number) =>
      `${sets === 1 ? 'tu serie' : `tus ${sets} series`}, récords y metas, en el historial.`,
    noHistory: 'No tiene series anotadas: se borra del todo.',
    yes: 'Sí, borrar',
  },
  new: {
    example: 'Ej. Remo Gironda',
    muscle: 'Músculo principal',
    pickMuscle: 'Elige el músculo',
    kind: 'Tipo',
    kindNote: 'Compuesto: mueve varias articulaciones (press, remo). Aislamiento: una sola (curl, extensión).',
    firstVariant: 'Primera variante',
    variantName: 'Nombre de la variante (opcional)',
    save: 'Guardar ejercicio',
  },
};
