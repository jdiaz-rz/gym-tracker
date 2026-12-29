// Textos para traer un recorrido de un archivo GPX.
export const routeFile = {
  title: 'Agregar mapa',
  /** En una salida que no lo tiene. */
  add: { title: 'Agregar el mapa', detail: 'Con el recorrido que guardó tu reloj u otra app.' },
  fromFile: { title: 'Traerla de un archivo', detail: 'Con el recorrido que guardó tu reloj u otra app.' },
  how: 'Cómo traerlo',
  steps: {
    share: 'En Samsung Health abre esa caminata, carrera o salida en bici y elige compartir la ruta como GPX.',
    direct: 'Escoge Fortka para abrirlo aquí, o guarda el archivo en el celular.',
    save: 'Guarda el archivo.',
    pick: 'Si lo guardaste, elígelo con el botón de abajo.',
  },
  others: 'También sirve el GPX de otras apps.',
  noRoute:
    'Si el reloj empezó solo, lo normal es que no haya guardado la ruta. La próxima vez empieza la actividad tú en el reloj.',
  pick: 'Elegir el archivo',
  other: 'Elegir otro archivo',
  reading: 'Leyendo el archivo…',
  problems: {
    formato: 'Ese archivo no es un GPX.',
    vacio: 'Ese archivo no trae el camino. Lo normal es que el reloj no haya guardado la ubicación en esa salida.',
    hora: 'Ese archivo trae el camino, pero no a qué hora fue. Así no se puede saber de qué salida es.',
    grande: 'Ese archivo es demasiado grande para ser de una salida.',
    leer: 'El archivo no se pudo leer. Guárdalo en el celular y elígelo desde aquí.',
  },
  which: '¿De qué salida es?',
  fresh: 'Guardarla como nueva',
  freshDetail: 'Con la distancia y el tiempo del archivo.',
  sport: '¿Qué deporte fue?',
  mismatch: (file: string, outing: string) =>
    `Revisa que sea la misma. El archivo es del ${file}. La salida es del ${outing}.`,
  dayAnd: (day: string, distance: string) => `${day} (${distance})`,
  keeps: 'La salida conserva su distancia y su tiempo.',
  save: 'Poner el mapa',
  saveNew: 'Guardar salida',
  already: 'Esta salida ya tiene su recorrido.',
  see: 'Ver la salida',
  remove: 'Quitar el mapa',
  removeAsk: '¿Quitar el mapa de esta salida?',
  removeKeeps: 'La salida, con su distancia y su tiempo.',
  removeYes: 'Sí, quitarlo',
};
