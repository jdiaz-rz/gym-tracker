import type { routeFile as es } from '../es/route-file';
import { IPHONE } from '../device';

export const routeFile: typeof es = {
  title: 'Add the map',
  lead: 'With the route your watch or another app saved.',
  add: { title: 'Add the map', detail: 'With the route your watch or another app saved.' },
  fromFile: { title: 'Bring it from a file', detail: 'With the route your watch or another app saved.' },
  steps: {
    share: IPHONE
      ? ['Open the outing in the app that recorded it', 'Look for the option to export or share the route as GPX.']
      : ['Open the outing in Samsung Health', 'Tap the three dots and choose to share the route as GPX.'],
    direct: ['Choose Fortka', 'It opens right here. Or save the file on the phone.'],
    save: ['Save the file', 'Choose “Save to Files”.'],
    pick: ['If you saved it, find it', 'With the button below.'],
  },
  others: 'GPX files from other apps work too.',
  noRoute: {
    title: 'I can’t find the route',
    detail: 'If the watch started on its own',
    text: 'When the watch starts on its own, it usually doesn’t save the route. Next time, start the activity yourself on the watch.',
  },
  pick: 'Choose the file',
  other: 'Choose another file',
  reading: 'Reading the file…',
  problems: {
    formato: 'That file isn’t a GPX.',
    vacio: 'That file has no route in it. The watch most likely didn’t save the location for that outing.',
    hora: 'That file has the route, but not what time it was. There’s no way to tell which outing it belongs to.',
    grande: 'That file is too big to be from an outing.',
    leer: 'The file couldn’t be read. Save it on the phone and choose it from here.',
  },
  which: 'Which outing is it?',
  onDay: (sport, day) => `${day}’s ${sport.toLowerCase()}`,
  fits: 'It fits',
  fresh: 'It’s a new outing',
  freshDetail: 'Saved with the distance and time from the file',
  sport: 'Which sport was it?',
  mismatch: (file, outing) => `Check that it’s the same one. The file is from ${file}. The outing is from ${outing}.`,
  dayAnd: (day, distance) => `${day} (${distance})`,
  keeps: 'The outing keeps its distance and time.',
  save: 'Add the map',
  saveNew: 'Save outing',
  already: 'This outing already has its route.',
  see: 'See the outing',
  remove: 'Remove the map',
  removeAsk: 'Remove the map from this outing?',
  removeKeeps: 'The outing, with its distance and time.',
  removeYes: 'Yes, remove it',
};
