// Tus datos: el aviso al empezar, el permiso de salud, la política y el apartado de Ajustes.
import { ACCOUNTS, IPHONE } from '../device';

const cloud = IPHONE ? 'copia de iCloud de tu iPhone' : 'copia de Google de tu Android';
const cloudShort = IPHONE ? 'copia de iCloud' : 'copia de Google';
const optional = IPHONE
  ? 'Peso, molestias, medidas, fotos y ubicación son opcionales.'
  : 'Peso, molestias, medidas, fotos, ubicación y reloj son opcionales.';

/** "4 pesos, 2 molestias y 1 indicación". */
const list = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;

export const privacy = {
  ask: {
    title: 'Tus datos\nson tuyos',
    text: ACCOUNTS
      ? 'Para entrenar no hace falta cuenta. Sin ella, quien hizo la app no recibe nada de lo que anotas.'
      : 'Fortka no tiene cuentas ni servidor. Quien hizo la app no recibe nada de lo que anotas.',
    points: {
      what: {
        title: 'Guarda lo que anotas',
        text: 'Rutinas, series, salidas, metas, notas y tu perfil. Para mostrarte tu progreso y proponerte qué hacer. Sin anuncios.',
      },
      where: {
        title: 'Queda en este celular',
        text: `También en las copias que hagas y, si la tienes activada, en la ${cloudShort}.${ACCOUNTS ? ' A internet solo sube si entras con tu cuenta.' : ''}`,
      },
      /** Solo a quien ya sube su copia: acepta que siga allá. */
      cloud: {
        title: 'Tu copia en la nube sigue',
        text: 'Está en Estados Unidos y trae tus datos de salud, cerrados con tu código. Al aceptar autorizas que siga. Para quitarla, borra tu cuenta en Ajustes, Cuenta.',
      },
      apart: { title: 'Lo delicado se pregunta aparte', text: optional },
      training: {
        title: 'Tú decides cómo entrenas',
        text: 'Lo que propone es orientación general: no reemplaza a un médico ni a un entrenador.',
      },
    },
    yours: 'Lo ves, lo corriges o lo borras en Ajustes, Tus datos.',
    /** Una sola frase; `terms` y `policy` se tocan y abren su texto. */
    adult: {
      start: 'Al aceptar confirmas que tienes 18 años o más, autorizas guardar estos datos y aceptas las ',
      terms: 'condiciones de uso',
      middle: '. Lee también la ',
      policy: 'política de datos',
      end: '.',
    },
    accept: 'Aceptar y seguir',
    refuse: 'No aceptar',
  },
  refused: {
    title: 'Sin permiso no se guarda nada',
    fresh: 'Sin este permiso, Fortka no puede guardar tus entrenos. No se guardó nada tuyo.',
    used: 'Fortka no puede seguir guardando tus entrenos. Lo que ya anotaste sigue aquí: puedes llevarte una copia o borrarlo todo.',
    again: 'Volver a leer',
    copy: 'Llevarme una copia',
    copyDownloads: 'Queda en Descargas',
    copyShare: 'Eliges dónde guardarla',
    eraseHint: 'Antes te ofrece guardar una copia',
  },
  health: {
    title: 'Esto es sobre\ntu salud',
    text: 'No tienes que darlo: puedes usar Fortka sin estos datos.',
    points: {
      what: { title: 'Qué es', text: 'Tu peso, tus molestias y las indicaciones de tu médico: son datos de salud.' },
      why: {
        title: 'Para qué sirve',
        text: 'Tus rangos, las calorías y avisarte de los ejercicios que te pueden molestar.',
      },
      where: {
        title: 'Dónde queda',
        text: ACCOUNTS
          ? 'En este celular. Si entras con tu cuenta, también en la nube, cerrado con tu código. Lo borras en Ajustes, Tus datos.'
          : 'Donde está el resto de tus datos. Lo borras cuando quieras en Ajustes, Tus datos.',
      },
    },
    already: (weights: number, discomforts: number, indications: number) => {
      const parts = [
        weights ? (weights === 1 ? 'tu peso' : `${weights} pesos`) : '',
        discomforts ? (discomforts === 1 ? '1 molestia' : `${discomforts} molestias`) : '',
        indications ? (indications === 1 ? '1 indicación' : `${indications} indicaciones`) : '',
      ].filter(Boolean);
      return `Ya anotaste ${list(parts)}. Falta tu permiso para seguir guardándolo.`;
    },
    optional: 'Es opcional: Fortka funciona sin estos datos.',
    accept: 'Permitir y guardar',
    keep: 'Permitir',
    refuse: 'Ahora no',
    eraseNow: 'No, borrar lo que anoté',
    eraseAsk: '¿Borrar lo que anotaste de tu salud?',
    skipped: 'No se guardó: falta tu permiso para los datos de salud.',
  },
  mine: {
    title: 'Tus datos',
    page: 'Tus datos y permisos',
    row: 'Qué se guarda y borrar todo',
    intro: 'Están en este celular y en las copias que hagas. Quien hizo la app no los recibe.',
    /** Donde ya se puede entrar a una cuenta. */
    introCloud: 'Están en este celular y en las copias que hagas. A la nube solo suben si entras con tu cuenta.',
    stored: 'Lo que hay guardado',
    /** Debajo de cada número. */
    kinds: {
      sessions: (n: number): string => (n === 1 ? 'día de gimnasio' : 'días de gimnasio'),
      outings: (n: number): string => (n === 1 ? 'salida' : 'salidas'),
      weights: (n: number): string => (n === 1 ? 'peso' : 'pesos'),
      discomforts: (n: number): string => (n === 1 ? 'molestia' : 'molestias'),
      indications: (n: number): string => (n === 1 ? 'indicación' : 'indicaciones'),
      measures: (n: number): string => (n === 1 ? 'medida' : 'medidas'),
      photos: (n: number): string => (n === 1 ? 'foto' : 'fotos'),
      watch: (n: number): string => (n === 1 ? 'entreno del reloj' : 'entrenos del reloj'),
    },
    fix: 'Toca uno para corregirlo o borrarlo.',
    permissions: 'Lo que permitiste',
    general: 'Guardar tus entrenos',
    healthRow: 'Peso, molestias e indicaciones',
    bodyRow: 'Medidas y fotos',
    watchRow: 'Tu reloj',
    cloudRow: 'Copia en la nube',
    since: (date: string) => `Desde el ${date}`,
    ended: (date: string) => `Lo quitaste el ${date}`,
    notGiven: 'Sin permiso',
    generalHint: 'Se quita borrando todo.',
    withdrawAsk: '¿Quitar el permiso de salud?',
    withdrawLoses: 'todo tu peso corporal, tus molestias y las indicaciones de profesionales.',
    withdrawKeeps: 'tus entrenos, tus salidas y el resto de tu perfil.',
    fileNote: `No se puede deshacer. Las copias que ya guardaste en un archivo no cambian: bórralas aparte.${ACCOUNTS ? ' Si usas la nube, de ahí se borra con la próxima copia que suba.' : ''}`,
    withdrawYes: 'Quitar y borrar',
    withdrawn: 'Permiso de salud quitado',
    withdrawnHint: 'También se borraron esos datos.',
    policyHint: 'Quién responde, para qué se usan y tus derechos',
    erase: 'Borrar todos mis datos',
    first: {
      title: 'Antes de borrar, ¿quieres una copia?',
      text: 'Con ella puedes traer todo de vuelta. No lleva las fotos del cuerpo: para incluirlas, hazla en Ajustes, Copia de seguridad.',
      copy: 'Guardar una copia',
      go: 'Seguir sin copia',
      next: 'Seguir',
    },
    sure: {
      title: '¿Borrar todos tus datos?',
      /** `cloud`: también se va la cuenta. */
      loses: (cloud: boolean) =>
        `tus rutinas, entrenos, salidas, metas, notas, perfil, medidas, fotos, permisos${cloud ? ', las copias automáticas, tu cuenta y tu copia en la nube' : ' y las copias automáticas'}.`,
      keeps: `las copias que guardaste a mano${IPHONE ? ' y las automáticas que hayan quedado en otra carpeta' : ''}.`,
      note: `No se puede deshacer: la app queda como nueva. Lo que ya esté en la ${cloudShort} se borra desde allá.`,
      /** Cuando se va la cuenta. */
      moving:
        '¿Solo cambias de celular? Cancela, guarda tu código y sal de la cuenta en Ajustes: así la copia se queda en la nube.',
      /** La copia de la nube que no se borra, y por qué. */
      cloudStays: {
        otro: 'Tu copia en la nube la usa otro celular. Para borrarla, usa «Borrar mi cuenta» en ese.',
        cerrada:
          'Tu copia en la nube no se borra, porque la sesión se cerró. Para borrarla, entra antes en Ajustes, Cuenta.',
      },
      looking: 'Mirando qué hay en la nube…',
      yes: 'Borrar todo',
    },
    copied: 'Copia lista. Revisa que haya quedado donde querías.',
    erasing: 'Borrando…',
    /** Antes de por qué la nube no dejó. */
    nothingErased: 'No se borró nada.',
  },
  /** La política y las condiciones, juntas en una pantalla. */
  legal: {
    title: 'Datos y condiciones',
    row: 'Política y condiciones',
    rowHint: 'Quién responde y qué depende de ti',
    openAll: 'Abrir todo',
    closeAll: 'Cerrar todo',
  },
  policy: {
    title: 'Política de datos',
    version: (n: number, date: string) => `Versión ${n}, vigente desde el ${date}.`,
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
      ...(ACCOUNTS
        ? [
            {
              title: 'Si entras con una cuenta',
              text: [
                'Es opcional y sirve para recuperar tus datos en otro celular. Sin cuenta, nada de esto pasa.',
                'De la cuenta se guarda tu correo, un número interno, un número al azar que identifica tu celular, cuándo la usaste y qué versión de esta política aceptaste. Google también manda tu nombre y tu foto, pero no se guardan.',
                'Una parte de la copia va abierta: tus entrenos, rutinas y metas, y la fecha, la distancia y el tiempo de tus salidas. El servidor y quien hizo Fortka la podrían leer.',
                'Lo demás va cerrado con tu código de recuperación: tu perfil, peso, medidas, molestias, indicaciones, notas, recorridos, datos del reloj y fotos de las máquinas. Sin el código no lo puede abrir nadie, tampoco quien hizo Fortka.',
                'Las fotos de tu cuerpo no suben.',
                'Todo queda en Estados Unidos, en los servidores de Supabase, una empresa que lo guarda por encargo de quien hizo Fortka. Por seguridad, ahí también se anota desde qué dirección de internet y qué tipo de celular entras.',
              ],
            },
          ]
        : []),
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
          ACCOUNTS
            ? 'En este celular, dentro de la app. Si no entras con una cuenta, quien hizo Fortka no lo recibe ni lo puede ver.'
            : 'En este celular, dentro de la app. No hay servidor: quien hizo Fortka no lo recibe ni lo puede ver.',
          'En las copias que hagas. Les puedes poner contraseña en Ajustes; sin ella, guarda el archivo donde solo tú lo veas.',
          `Si la tienes activada, en la ${cloud}, que ${IPHONE ? 'Apple' : 'Google'} puede guardar en otros países. Las fotos del cuerpo no van ahí.`,
          ...(IPHONE
            ? [
                'Si prendes la copia automática, en la carpeta que elijas. Si es de iCloud Drive queda en tu cuenta de Apple, que la puede guardar en otros países; si es de otra nube, la guarda esa empresa.',
              ]
            : []),
          'Si prendes el mapa, el fondo se pide a OpenFreeMap, en Alemania y Finlandia. No recibe tu recorrido, pero sí ve qué zona miras y la dirección de internet de tu conexión.',
          'Lo que tú compartas, como una imagen o las instrucciones para una IA, lo recibe quien tú elijas.',
          ...(email
            ? [
                `Si escribes a ${email} para contar un problema o preguntar algo, llegan tu correo y lo que escribiste. Se usan solo para responderte y arreglarlo, y quedan en Gmail, que los puede guardar en otros países.`,
              ]
            : []),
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
        text: [
          'Hasta que lo borres o desinstales la app. Las copias que hiciste duran hasta que las borres tú.',
          ...(email
            ? ['Los correos que mandes, hasta resolver lo que contaste. Puedes pedir que se borren antes.']
            : []),
          ...(ACCOUNTS
            ? [
                'En la nube quedan tus 3 últimas copias, hasta que borres tu cuenta en Ajustes, Cuenta. Desinstalar la app no la borra. Los registros técnicos de Supabase pueden durar unos días más.',
                'Si quitas el permiso de salud, esos datos también se borran de la nube con la próxima copia que suba.',
              ]
            : []),
        ],
      },
      {
        title: 'Tus derechos',
        text: [
          'Puedes ver, corregir, copiar y borrar tus datos, y quitar cada permiso, gratis y cuando quieras, en Ajustes, Tus datos. Ahí también está la prueba de lo que aceptaste.',
          ...(ACCOUNTS && email
            ? [`Si perdiste el celular, escribe a ${email} desde el correo de tu cuenta para pedir que se borre.`]
            : []),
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
