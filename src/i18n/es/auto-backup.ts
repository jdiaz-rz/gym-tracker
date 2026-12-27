// Textos de la copia automática.
export const autoBackup = {
  title: 'Copia automática',
  on: 'Al salir de la app, si algo cambió. En Descargas > Fortka quedan las de los últimos 5 días con cambios.',
  off: 'Guarda una sola al salir de la app, en Descargas > Fortka.',
  privacy: 'El archivo no lleva contraseña: trae tu peso, tus molestias, las fotos de las máquinas y tus recorridos.',
  when: (ago: string, time: string) => `${ago}, ${time}`,
  ask: '¿Guardar una copia sola?',
  askWhat:
    'Al salir de la app se guarda una copia de tus datos en Descargas > Fortka. No usa internet y se conservan las de los últimos 5 días con cambios.',
  yes: 'Sí, guardarla',
  no: 'No, gracias',
  done: 'Copia automática prendida',
  doneWhere: 'La primera ya está en Descargas > Fortka.',
  doneLater: 'La puedes apagar en Ajustes, Copia de seguridad.',
  declined: 'La puedes prender cuando quieras en Ajustes, Copia de seguridad.',
  failed: 'No se pudo guardar la copia automática',
  failedWhy: 'Mira si el celular tiene espacio y vuelve a intentarlo. Tus datos siguen en la app.',
  retry: 'Reintentar',
  outside: 'Guarda una copia fuera del celular',
  outsideLast: (ago: string) => `La última que compartiste fue ${ago}.`,
  outsideNone: 'La copia automática está en este mismo celular.',
  outsideWhy: 'Si lo pierdes o se daña, solo te salva una que esté en Drive o en tu correo.',
};
