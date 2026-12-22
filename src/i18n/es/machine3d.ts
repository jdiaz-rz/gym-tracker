// Textos de las máquinas en 3D.
import type { PartId } from '@/domain/machine-3d';

const parts: Record<PartId, { name: string; what: string }> = {
  respaldo: { name: 'Respaldo', what: 'Donde apoyas la espalda. En muchas prensas se puede inclinar más o menos.' },
  asiento: { name: 'Asiento', what: 'Donde apoyas la cadera. En algunas máquinas se acerca o se aleja.' },
  plataforma: { name: 'Plataforma', what: 'Donde pones los pies y empujas. Baja hacia ti y vuelve a subir.' },
  discos: { name: 'Discos', what: 'Aquí se carga el peso, igual en los dos lados.' },
  seguros: { name: 'Seguros', what: 'Traban la plataforma. Se sueltan al empezar y se vuelven a poner al terminar.' },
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
    some: 'Por ahora solo la prensa 45° está en 3D.',
  },
};
