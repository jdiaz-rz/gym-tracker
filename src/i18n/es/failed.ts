// Textos de la pantalla que sale cuando algo falla, en español.
export const failed = {
  screen: {
    title: 'Esta pantalla falló',
    text: 'La app sigue bien. Vuelve a intentarlo o sigue en otra parte.',
    safe: 'Lo que ya guardaste sigue aquí.',
  },
  /** Falló toda la app: no se sabe si alcanzó a leer los datos, pero el archivo no se borra. */
  app: {
    title: 'Fortka no puede seguir',
    text: 'Si vuelve a pasar, ciérrala y ábrela otra vez. No la desinstales: tus datos están guardados en ella.',
    safe: 'Tus datos no se borran.',
  },
  retry: 'Volver a intentar',
  goTo: (place: string): string => `Ir a ${place}`,
  settingsWhy: 'En Ajustes puedes guardar una copia de tus datos.',
  /** Falló un botón: la pantalla sigue ahí. */
  action: {
    title: 'No se pudo hacer',
    text: 'Revisa si quedó guardado e intenta otra vez.',
  },
  detail: (why: string): string => `Detalle: ${why}`,
};
