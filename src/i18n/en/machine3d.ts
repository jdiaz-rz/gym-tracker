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
    respaldo: { name: 'Backrest', what: 'Where your back rests. On some machines it reclines or moves.' },
    asiento: { name: 'Seat', what: 'Where your hips rest. On some machines you can move it.' },
    plataforma: {
      name: 'Platform',
      what: 'Where you put your feet and push. It comes down toward you and goes back up.',
    },
    discos: { name: 'Plates', what: 'The weight goes here, the same on both sides.' },
    seguros: {
      name: 'Safety locks',
      what: 'They lock the platform. Release them to start and put them back when you finish.',
    },
    rodillo: {
      name: 'Thigh pad',
      what: 'It sits right above your thighs, so the weight doesn’t lift you off the seat.',
    },
    apoyapies: { name: 'Footrests', what: 'Put your feet here, with your knees slightly bent.' },
    manijas: {
      name: 'Handles',
      what: 'You push from here. If there are two grips, the horizontal one opens your elbows more and the other keeps them closer.',
    },
    altura: {
      name: 'Height',
      what: 'The pulley slides up and down the post: pull the pin, move it and put the pin back.',
    },
    agarre: { name: 'Handle', what: 'You pull from here. Unhook it to switch between rope, bar or single handle.' },
    placas: { name: 'Weight stack', what: 'The weight. Only the plates from the pin up are lifted.' },
    pasador: { name: 'Pin', what: 'It picks the weight: push it all the way into the hole of the plate you want.' },
  },
  tips: {
    'polea-alta': 'For this exercise it usually goes at the top.',
    'polea-media': 'For this exercise it usually goes at mid height, between chest and face.',
    'polea-baja': 'For this exercise it usually goes at the bottom.',
    'asiento-pecho': 'Here, set it so the handles line up with the middle of your chest.',
    'asiento-pecho-alto': 'Here, set it so the handles line up with your upper chest.',
    'asiento-pecho-bajo': 'Here, set it so the handles line up with your lower chest.',
    'asiento-hombros': 'Here, set it so the handles are at shoulder height.',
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
    some: 'For now the 45° leg press, the cable machines, the lat pulldown, the seated row and the press machines are in 3D.',
  },
};
