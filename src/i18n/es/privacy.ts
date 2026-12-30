// Tus datos: el aviso al empezar, el permiso de salud, la política y el apartado de Ajustes.
import { IPHONE } from '../device';

const cloud = IPHONE ? 'copia de iCloud de tu iPhone' : 'copia de Google de tu Android';
const optional = IPHONE
  ? 'El peso, las molestias, las medidas, las fotos y la ubicación son opcionales.'
  : 'El peso, las molestias, las medidas, las fotos, la ubicación y el reloj son opcionales.';

export const privacy = {
  ask: {
    title: 'Tus datos\nson tuyos',
    text: 'Fortka no tiene cuentas ni servidor. Quien hizo la app no recibe nada de lo que anotas.',
    points: {
      what: {
        title: 'Qué guarda',
        text: 'Tus rutinas, series, salidas, metas y notas, y lo que quieras poner en tu perfil.',
      },
      why: { title: 'Para qué', text: 'Para mostrarte tu progreso y proponerte qué hacer. Sin anuncios.' },
      where: {
        title: 'Dónde',
        text: `En este celular, en las copias que hagas y, si la tienes activada, en la ${cloud}.`,
      },
      apart: { title: 'Lo más delicado se pregunta aparte', text: optional },
      yours: { title: 'Tú mandas', text: 'Puedes verlo, corregirlo o borrarlo en Ajustes, Tus datos.' },
      training: {
        title: 'Tú decides cómo entrenas',
        text: 'Lo que propone es orientación general: no reemplaza a un médico ni a un entrenador.',
      },
    },
    policy: 'Leer la política de datos',
    terms: 'Leer las condiciones de uso',
    adult:
      'Al aceptar confirmas que tienes 18 años o más, autorizas guardar estos datos y aceptas las condiciones de uso.',
    accept: 'Aceptar y seguir',
    refuse: 'No aceptar',
  },
  refused: {
    title: 'Sin permiso no se guarda nada',
    fresh: 'Sin este permiso, Fortka no puede guardar tus entrenos. No se guardó nada tuyo.',
    used: 'Sin este permiso, Fortka no puede seguir guardando tus entrenos. Lo que ya anotaste sigue aquí: puedes llevarte una copia o borrarlo todo.',
    again: 'Volver a leer',
    copy: 'Llevarme una copia',
  },
  health: {
    title: 'Esto es sobre\ntu salud',
    text: 'Tu peso, tus molestias y las indicaciones de tu médico son datos de salud. No tienes que darlos: puedes usar Fortka sin ellos.',
    why: 'Sirven para tus rangos, las calorías y para avisarte de los ejercicios que te pueden molestar.',
    where: 'Quedan en los mismos lugares que el resto de tus datos. Los borras cuando quieras en Ajustes, Tus datos.',
    already: 'Ya tienes algo de esto anotado. Falta tu permiso para seguir guardándolo.',
    accept: 'Permitir y guardar',
    keep: 'Permitir',
    refuse: 'Ahora no',
    eraseNow: 'No, borrar lo que anoté',
    eraseAsk: '¿Borrar lo que anotaste de tu salud?',
    skipped: 'No se guardó: falta tu permiso para los datos de salud.',
  },
  mine: {
    title: 'Tus datos',
    row: 'Qué se guarda, permisos y borrar todo',
    group: 'Privacidad y condiciones',
    intro: 'Están en este celular y en las copias que hagas. Quien hizo la app no los recibe.',
    stored: 'Lo que hay guardado',
    kinds: {
      sessions: 'Días de gimnasio',
      outings: 'Salidas',
      weights: 'Peso corporal',
      discomforts: 'Molestias e indicaciones',
      measures: 'Medidas del cuerpo',
      photos: 'Fotos del cuerpo',
      watch: 'Entrenos del reloj',
    },
    fix: 'Cada cosa se corrige o se borra en su propia pantalla.',
    permissions: 'Lo que permitiste',
    general: 'Guardar tus entrenos',
    healthRow: 'Peso, molestias e indicaciones',
    bodyRow: 'Medidas y fotos',
    watchRow: 'Tu reloj',
    since: (date: string) => `Desde el ${date}`,
    ended: (date: string) => `Lo quitaste el ${date}`,
    notGiven: 'Sin permiso',
    generalHint: 'Para quitarlo, borra todos tus datos aquí abajo.',
    withdraw: 'Quitar el permiso de salud',
    withdrawAsk: '¿Quitar el permiso de salud?',
    withdrawLoses: 'todo tu peso corporal, tus molestias y las indicaciones de profesionales.',
    withdrawKeeps: 'tus entrenos, tus salidas y el resto de tu perfil.',
    fileNote: 'No se puede deshacer. Las copias que ya guardaste en un archivo no cambian: bórralas aparte.',
    withdrawYes: 'Quitar y borrar',
    withdrawn: 'Quitaste el permiso y se borraron esos datos.',
    policy: 'Política de datos',
    policyHint: 'Quién responde, para qué se usan y tus derechos',
    erase: 'Borrar todos mis datos',
    first: {
      title: 'Antes de borrar, ¿quieres una copia?',
      text: 'Con ella puedes traer todo de vuelta. No lleva las fotos del cuerpo: para incluirlas, haz la copia en Ajustes, Copia de seguridad.',
      copy: 'Guardar una copia',
      go: 'Seguir sin copia',
      next: 'Seguir',
    },
    sure: {
      title: '¿Borrar todos tus datos?',
      loses: `tus rutinas, entrenos, salidas, metas, notas, perfil, medidas, fotos y permisos${IPHONE ? '' : ', y las copias automáticas'}.`,
      keeps: 'las copias que guardaste a mano.',
      note: `No se puede deshacer. La app queda como nueva. Lo que ya esté en la ${cloud} se cambia o se borra desde allá.`,
      yes: 'Borrar todo',
    },
    copied: 'Copia lista. Revisa que haya quedado donde querías.',
    erasing: 'Borrando…',
  },
  policy: {
    title: 'Política de datos',
    version: (n: number, date: string) => `Versión ${n}, vigente desde el ${date}`,
    sections: (who: string | null, email: string | null): { title: string; text: string[] }[] => [
      {
        title: 'Quién responde',
        text: [
          who ? `Fortka la hace ${who}, en Colombia.` : 'Fortka la hace una persona en Colombia.',
          email
            ? `Para preguntas o reclamos sobre tus datos, escribe a ${email}.`
            : 'Esta es una versión de prueba: para preguntas o reclamos sobre tus datos, escríbele a quien te pasó la app.',
        ],
      },
      {
        title: 'Qué se guarda',
        text: [
          'Lo que anotas: rutinas, ejercicios, series, metas, notas y fotos de las máquinas.',
          'Tus salidas: distancia, tiempo y recorrido. La ubicación solo se usa mientras grabas una salida.',
          'Tu perfil, si lo llenas: objetivo, experiencia, fecha de nacimiento y con quién comparas tu fuerza.',
          'Datos de salud y del cuerpo, solo si los permites aparte: peso, molestias, indicaciones, medidas y fotos.',
          ...(IPHONE ? [] : ['Si conectas tu reloj: pulso, calorías, distancia y pasos de tus entrenos y salidas.']),
          'Cuándo diste o quitaste cada permiso.',
        ],
      },
      {
        title: 'Para qué',
        text: [
          'Para mostrarte tu progreso, proponerte pesos y rutinas, calcular tus rangos y calorías, y avisarte del descanso.',
          'No se usa para anuncios, no se vende y no se hacen estadísticas con tus datos.',
        ],
      },
      {
        title: 'Dónde está y quién lo ve',
        text: [
          'En este celular, dentro de la app. No hay servidor: quien hizo Fortka no lo recibe ni lo puede ver.',
          'En las copias que hagas. El archivo no tiene contraseña: guárdalo donde solo tú lo veas.',
          `Si la tienes activada, en la ${cloud}, que ${IPHONE ? 'Apple' : 'Google'} puede guardar en otros países. Las fotos del cuerpo no van ahí.`,
          'Si prendes el mapa, el fondo se pide a OpenFreeMap, en Alemania y Finlandia. No recibe tu recorrido, pero sí ve qué zona miras y la dirección de internet de tu conexión.',
          'Lo que tú compartas, como una imagen o las instrucciones para una IA, lo recibe quien tú elijas.',
        ],
      },
      {
        title: 'Lo delicado es opcional',
        text: [
          'El peso, las molestias, las indicaciones, las medidas, las fotos y el pulso son datos sensibles. Nadie te obliga a darlos y Fortka funciona sin ellos.',
        ],
      },
      { title: 'Solo para mayores de edad', text: ['Fortka es para personas de 18 años o más.'] },
      {
        title: 'Cuánto tiempo',
        text: ['Hasta que lo borres o desinstales la app. Las copias que hiciste duran hasta que las borres tú.'],
      },
      {
        title: 'Tus derechos',
        text: [
          'Puedes ver, corregir, copiar y borrar tus datos, y quitar cada permiso, gratis y cuando quieras, en Ajustes, Tus datos. Ahí también está la prueba de lo que aceptaste.',
          'Si escribes con una consulta, la respuesta llega en máximo 10 días hábiles; si es un reclamo, en máximo 15.',
          'Si no quedas conforme con la respuesta, puedes quejarte ante la Superintendencia de Industria y Comercio de Colombia.',
        ],
      },
      {
        title: 'Si esto cambia',
        text: ['Si cambia algo importante, la app te lo muestra y vuelve a pedir tu permiso antes de seguir.'],
      },
    ],
  },
};
