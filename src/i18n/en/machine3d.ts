// Texts for the 3D machines.
import type { Dict } from '../es';

export const machine3d: Dict['machine3d'] = {
  show: 'See the machine in 3D',
  hide: 'Hide',
  hidden: 'It won’t open by itself anymore. You can turn it back on in Settings > 3D machines.',
  enlarge: 'Enlarge the 3D machine',
  shrink: 'Make it small',
  play: 'See the movement',
  pause: 'Pause',
  reset: 'Back to the first view',
  partsTitle: 'Tap a part to find it:',
  parts: {
    respaldo: { name: 'Backrest', what: 'Where your back rests. On many leg presses it can recline more or less.' },
    asiento: { name: 'Seat', what: 'Where your hips rest. On some machines it moves closer or farther.' },
    plataforma: {
      name: 'Platform',
      what: 'Where you put your feet and push. It comes down toward you and goes back up.',
    },
    discos: { name: 'Plates', what: 'The weight goes here, the same on both sides.' },
    seguros: {
      name: 'Safety locks',
      what: 'They lock the platform. Release them to start and put them back when you finish.',
    },
  },
  withLevel: (name, level) => `${name} · ${level}`,
  note: 'Turn it with one finger and zoom with two. It’s a simple drawing: the one in your gym may look different.',
  failed: 'This phone couldn’t show the 3D.',
  a11y: '3D drawing of the machine',
  settings: {
    title: 'On the exercise page',
    open: 'Show right away',
    tap: 'Only when tapped',
    openHint: 'The 3D appears still when you open the page and moves when you tap “See the movement”.',
    tapHint: 'The page shows a button to open it.',
    sheetTitle: 'On the sheet where you log sets',
    sheetOpen: 'Show it small',
    sheetHint: 'It appears small and still; tap it to enlarge it. If the machine has your photo, you see your photo.',
    sheetTapHint: 'The sheet shows a button to open it.',
    some: 'For now only the 45° leg press is in 3D.',
  },
};
