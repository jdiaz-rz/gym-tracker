// Textos de las máquinas en 3D.
import type { PartId } from '@/domain/machine-3d';
import type { PartTip } from '@/domain/machine-3d/types';

const parts: Record<PartId, { name: string; what: string }> = {
  respaldo: { name: 'Respaldo', what: 'Donde apoyas la espalda. En algunas máquinas se puede inclinar o mover.' },
  asiento: { name: 'Asiento', what: 'Donde apoyas la cadera. En algunas máquinas se puede mover.' },
  plataforma: { name: 'Plataforma', what: 'Donde pones los pies y empujas. Baja hacia ti y vuelve a subir.' },
  discos: { name: 'Discos', what: 'Aquí se carga el peso, igual en los dos lados.' },
  seguros: { name: 'Seguros', what: 'Traban la plataforma. Se sueltan al empezar y se vuelven a poner al terminar.' },
  rodillo: { name: 'Rodillo', what: 'Va justo encima de los muslos, para que el peso no te levante del asiento.' },
  apoyapies: { name: 'Apoyapiés', what: 'Pon aquí los pies, con las rodillas un poco dobladas.' },
  manijas: {
    name: 'Manijas',
    what: 'De aquí empujas. Si hay dos agarres, la barra acostada abre más los codos y la otra los deja más cerca del cuerpo.',
  },
  altura: { name: 'Altura', what: 'La polea sube y baja por el poste: saca el seguro, muévela y vuelve a ponerlo.' },
  agarre: { name: 'Agarre', what: 'De aquí jalas. Se quita del gancho y se cambia por cuerda, barra o manija.' },
  placas: { name: 'Placas', what: 'El peso. Suben solo las que quedan del pasador hacia arriba.' },
  pasador: { name: 'Pasador', what: 'Elige el peso: mételo en el agujero de la placa que quieras, hasta el fondo.' },
  barra: { name: 'Barra', what: 'Sube y baja por las guías, siempre derecha. Lo rojo marca dónde van las manos.' },
  ganchos: {
    name: 'Ganchos',
    what: 'Traban la barra en los pines del poste. Gira la barra para soltarla al empezar y para engancharla al terminar.',
  },
  topes: {
    name: 'Topes',
    what: 'Frenan la barra si no puedes subirla. Ponlos apenas más abajo de tu punto más bajo.',
  },
  banco: { name: 'Banco', what: 'No es parte de la máquina: tráelo y céntralo entre las guías.' },
  escalon: { name: 'Escalón', what: 'Apoya la punta de los pies y deja los talones en el aire.' },
};

const tips: Record<PartTip, string> = {
  'polea-alta': 'En este ejercicio suele ir arriba.',
  'polea-media': 'En este ejercicio suele ir a media altura, entre el pecho y la cara.',
  'polea-baja': 'En este ejercicio suele ir abajo.',
  'asiento-pecho': 'Aquí, déjalo de modo que las manijas queden a la mitad del pecho.',
  'asiento-pecho-alto': 'Aquí, déjalo de modo que las manijas queden en la parte alta del pecho.',
  'asiento-pecho-bajo': 'Aquí, déjalo de modo que las manijas queden en la parte baja del pecho.',
  'asiento-hombros': 'Aquí, déjalo de modo que las manijas queden a la altura de los hombros.',
  'barra-pecho': 'Aquí baja a la mitad del pecho; agárrala un poco más abierto que los hombros.',
  'barra-pecho-alto': 'Aquí baja a la parte alta del pecho; agárrala un poco más abierto que los hombros.',
  'barra-cerrado': 'Aquí baja a la parte baja del pecho; agárrala al ancho de los hombros.',
  'barra-cara': 'Aquí pasa justo por delante de la cara y baja hasta la barbilla.',
  'barra-cadera': 'Aquí va sobre la cadera, con una almohadilla para que no te lastime.',
  'barra-trapecios': 'Aquí va sobre la parte alta de la espalda, no sobre el cuello.',
  'banco-plano': 'Aquí va plano, con la barra encima del pecho.',
  'banco-inclinado': 'Aquí va inclinado, entre 30 y 45 grados.',
  'banco-derecho': 'Aquí va casi derecho.',
  'banco-espalda': 'Aquí va atravesado: apoya la parte alta de la espalda en el borde.',
  'banco-pie': 'Aquí va atrás y atravesado: apoya el empeine del pie de atrás.',
};

export const machine3d = {
  show: 'Ver la máquina en 3D',
  hide: 'Ocultar',
  hidden: 'Ya no se abrirá sola. Puedes volver a activarla en Ajustes > Máquinas en 3D.',
  enlarge: 'Agrandar la máquina en 3D',
  shrink: 'Hacer pequeña',
  play: 'Ver movimiento',
  pause: 'Pausar',
  reset: 'Volver a la vista inicial',
  partsTitle: 'Toca una parte para ubicarla:',
  parts,
  tips,
  withLevel: (name: string, level: number) => `${name} · ${level}`,
  note: 'Gírala con un dedo y acércala con dos. Es un dibujo sencillo: la de tu gimnasio puede ser distinta.',
  failed: 'Este celular no pudo mostrar el 3D.',
  a11y: 'Dibujo en 3D de la máquina',
  settings: {
    title: 'En la ficha del ejercicio',
    open: 'Mostrar de una vez',
    tap: 'Solo al tocar',
    openHint: 'El 3D aparece quieto al abrir la ficha y se mueve cuando tocas «Ver movimiento».',
    tapHint: 'La ficha muestra un botón para abrirlo.',
    sheetTitle: 'En la hoja donde anotas las series',
    sheetOpen: 'Mostrar pequeña',
    sheetHint: 'Aparece pequeña y quieta; tócala para agrandarla. Si le pusiste foto a la máquina, se ve tu foto.',
    sheetTapHint: 'La hoja muestra un botón para abrirla.',
    some: 'Por ahora están en 3D la prensa 45°, las poleas, el jalón al pecho, el remo sentado, los press en máquina y la Smith.',
  },
};
