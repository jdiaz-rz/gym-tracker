// Textos para traer un recorrido de un archivo GPX.
import { IPHONE } from '../device';

export const routeFile = {
  title: 'Agregar el mapa',
  lead: 'Con el recorrido que guardó tu reloj u otra app.',
  /** En una salida que no lo tiene. */
  add: { title: 'Agregar el mapa', detail: 'Con el recorrido que guardó tu reloj u otra app.' },
  fromFile: { title: 'Traerla de un archivo', detail: 'Con el recorrido que guardó tu reloj u otra app.' },
  steps: {
    share: IPHONE
      ? ['Abre la salida en la app donde la grabaste', 'Busca la opción de exportar o compartir la ruta como GPX.']
      : ['Abre la salida en Samsung Health', 'Toca los tres puntos y elige compartir la ruta como GPX.'],
    direct: ['Escoge Fortka', 'Se abre aquí mismo. O guarda el archivo en el celular.'],
    save: ['Guarda el archivo', 'Escoge «Guardar en Archivos».'],
    pick: ['Si lo guardaste, búscalo', 'Con el botón de abajo.'],
  } satisfies Record<string, [string, string]>,
  others: 'También sirve el GPX de otras apps.',
  noRoute: {
    title: 'No encuentro la ruta',
    detail: 'Si el reloj empezó solo',
    text: 'Cuando el reloj empieza solo, lo normal es que no guarde el camino. La próxima vez empieza la actividad tú en el reloj.',
  },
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
  onDay: (sport: string, day: string) => `${sport} del ${day.toLowerCase()}`,
  fits: 'Coincide',
  fresh: 'Es una salida nueva',
  freshDetail: 'Se guarda con la distancia y el tiempo del archivo',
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
