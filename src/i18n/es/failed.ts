// Textos de la pantalla que sale cuando algo falla, en español.
export const failed = {
  title: 'Algo falló',
  screen: 'Esta pantalla no se pudo mostrar. Lo que ya guardaste sigue en este celular.',
  /** Falló toda la app: no se sabe si alcanzó a leer los datos, pero el archivo no se borra. */
  app: 'La app no puede seguir, pero tus datos no se borran. No la desinstales: están guardados en ella.',
  appNext: 'Si vuelve a pasar, cierra la app y ábrela otra vez.',
  retry: 'Volver a intentar',
  home: 'Ir al inicio',
  settings: 'Ir a Ajustes',
  settingsWhy: 'En Ajustes puedes guardar una copia de tus datos.',
  /** Falló un botón: la pantalla sigue ahí. */
  action: {
    title: 'No se pudo hacer',
    text: 'Si estabas guardando algo, revisa si quedó e intenta otra vez.',
  },
  detail: (why: string): string => `Detalle: ${why}`,
};
