// Textos de la copia automática. En iPhone la carpeta la elige la persona.
import { IPHONE } from '../device';

export const autoBackup = {
  title: 'Copia automática',
  on: `Al salir de la app, si algo cambió. ${IPHONE ? 'Quedan' : 'En Descargas > Fortka quedan'} las de los últimos 5 días con cambios.`,
  off: `Guarda una sola al salir de la app, en ${IPHONE ? 'la carpeta que elijas' : 'Descargas > Fortka'}.`,
  privacy: `Trae tu peso, tus molestias, las fotos de las máquinas${IPHONE ? ' y tus recorridos' : ', tus recorridos y lo que haya medido tu reloj'}. Sin contraseña, lo puede leer cualquiera que tenga el archivo.`,
  /** La carpeta, solo en iPhone. */
  folder: (path: string) => `Carpeta: ${path}`,
  changeFolder: 'Cambiar carpeta',
  /** La lista del iPhone abre en «Recientes», que casi siempre está vacía. */
  howTo: 'En la lista que se abre, toca Explorar, entra a iCloud Drive o a «En mi iPhone» y toca Abrir.',
  onPhone: 'En mi iPhone',
  moved: 'Las próximas van a la carpeta nueva. Las de antes se quedan en la anterior.',
  lockTip: 'Es mejor ponerle contraseña: la copia lleva tu peso, tus molestias y tus recorridos.',
  lock: 'Poner contraseña',
  otherFolder: 'Elegir otra carpeta',
  noFolder: 'No se pudo usar esa carpeta. Prueba con otra.',
  notErased: 'Quedan copias automáticas',
  notErasedHow: (path: string) =>
    `Lo de la app ya se borró, pero el iPhone no dejó borrar las copias. Bórralas en Archivos, en ${path}.`,
  understood: 'Entendido',
  when: (ago: string, time: string) => `${ago}, ${time}`,
  ask: '¿Guardar una copia sola?',
  askDetail: 'Todavía no tienes ninguna automática',
  askWhat: IPHONE
    ? 'Al salir de la app se guarda una copia de tus datos en la carpeta que elijas, y se conservan las de los últimos 5 días con cambios. En iCloud Drive se salva aunque pierdas el iPhone: queda en tu cuenta de Apple, que la puede guardar en otros países. Quien hizo la app no la recibe.'
    : 'Al salir de la app se guarda una copia de tus datos en Descargas > Fortka. No usa internet y se conservan las de los últimos 5 días con cambios.',
  yes: IPHONE ? 'Elegir carpeta' : 'Sí, guardarla',
  no: 'No, gracias',
  done: 'Copia automática prendida',
  doneWhere: IPHONE
    ? 'La primera ya está en la carpeta que elegiste, dentro de Fortka.'
    : 'La primera ya está en Descargas > Fortka.',
  doneLater: 'La puedes apagar en Ajustes, Copia de seguridad.',
  declinedTitle: 'Sin copia automática',
  declined: 'La puedes prender cuando quieras en Ajustes, Copia de seguridad.',
  failed: 'No se guardó la copia automática',
  failedDetail: 'Tus datos siguen en la app',
  failedWhy: IPHONE
    ? 'Mira si el iPhone tiene espacio y si la carpeta sigue ahí, o elige otra.'
    : 'Mira si el celular tiene espacio y vuelve a intentarlo.',
  retry: 'Reintentar',
  outside: 'Guarda una copia fuera del celular',
  outsideLast: (ago: string) => `La última que compartiste fue ${ago}.`,
  outsideNone: 'La copia automática está en este mismo celular.',
  outsideWhy: 'Si lo pierdes o se daña, solo te salva una que esté en internet o en tu correo.',
};
