// Textos de la copia automática. En iPhone la carpeta la elige la persona.
import { IPHONE } from '../device';

export const autoBackup = {
  title: 'Copia automática',
  on: 'Al salir de la app, si algo cambió. Quedan las de los últimos 5 días.',
  off: 'Guarda una sola, al salir de la app.',
  privacy: `La copia trae tu peso, tus molestias${IPHONE ? ' y tus recorridos' : ', tus recorridos y lo del reloj'}. Sin contraseña la lee cualquiera que tenga el archivo.`,
  /** La carpeta, solo en iPhone. */
  folder: 'Carpeta',
  downloads: IPHONE ? '' : 'Descargas > Fortka',
  /** La lista del iPhone abre en «Recientes», que casi siempre está vacía. */
  pick: {
    title: 'Elige dónde se guarda',
    text: 'Tu iPhone abre una lista de carpetas. Haz esto:',
    steps: [
      { title: 'Toca «Explorar»', text: 'Abre en «Recientes», que casi siempre está vacía.' },
      { title: 'Entra a iCloud Drive', text: 'Se salva aunque pierdas el iPhone. También sirve «En mi iPhone».' },
      { title: 'Toca «Abrir»', text: 'Fortka crea ahí su carpeta.' },
    ],
    note: 'En iCloud Drive queda en tu cuenta de Apple, que la puede guardar en otros países. Quien hizo la app no la recibe.',
    go: 'Elegir carpeta',
  },
  onPhone: 'En mi iPhone',
  moved: 'Las próximas van a la carpeta nueva. Las de antes se quedan en la anterior.',
  lockTip: 'Es mejor ponerle contraseña: la copia lleva tu peso, tus molestias y tus recorridos.',
  otherFolder: 'Elegir otra carpeta',
  noFolder: 'No se pudo usar esa carpeta. Prueba con otra.',
  notErased: 'Quedan copias automáticas',
  notErasedHow: (path: string) =>
    `Lo de la app ya se borró, pero el iPhone no dejó borrar las copias. Bórralas en Archivos, en «${path}».`,
  understood: 'Entendido',
  when: (ago: string, time: string) => `${ago}, ${time}`,
  ask: '¿Guardar una copia sola?',
  askDetail: 'Todavía no tienes ninguna automática',
  askWhat: `Al salir de la app se guarda una copia de tus datos en ${IPHONE ? 'la carpeta que elijas' : 'Descargas > Fortka, sin usar internet'}. Quedan las de los últimos 5 días con cambios.`,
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
