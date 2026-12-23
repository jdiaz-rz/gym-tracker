// Textos de la prueba del GPS (temporal, ver docs/plan-deportes.md).
export const gps = {
  detail: 'Ver si mide con la pantalla apagada',
  onlyPhone: 'Esta prueba solo funciona en la app del celular.',
  intro:
    'Sirve para saber si el celular sigue midiendo con la pantalla apagada, antes de hacer Running y Ciclismo. Camina unos 20 minutos al aire libre.',
  steps: [
    'Empieza también en otra app que mida distancia, para comparar.',
    'Toca «Empezar», apaga la pantalla y guarda el celular.',
    'Al volver, toca «Terminar» y toma una captura del resultado.',
  ],
  privacy:
    'Usa tu ubicación solo durante la prueba. Queda en este celular, fuera de tus copias, y la puedes borrar al terminar.',
  start: 'Empezar',
  stop: 'Terminar',
  again: 'Hacer otra prueba',
  clear: 'Borrar la prueba',
  notice: { title: 'Prueba del GPS en curso', body: 'Midiendo tu recorrido. Tócalo para volver a la app.' },
  running: 'Midiendo…',
  waiting: 'Buscando señal. Al aire libre tarda menos.',
  result: 'Resultado',
  distance: 'Distancia',
  time: 'Tiempo',
  points: 'Puntos del GPS',
  away: 'Con la app fuera de pantalla',
  gap: 'Rato más largo sin puntos',
  delay: 'Mayor demora en llegar',
  accuracy: 'Error típico',
  problems: {
    permiso: 'Sin el permiso de ubicación no se puede medir. Dáselo a la app en los ajustes del celular.',
    aproximada: 'El permiso está en «Aproximada». Cámbialo a «Precisa» en los ajustes del celular.',
    apagado: 'La ubicación del celular está apagada. Enciéndela y vuelve a tocar «Empezar».',
    error: (why: string) => `No se pudo empezar: ${why}`,
  },
};
