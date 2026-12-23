// GPS test texts in English. Same keys as es/gps.ts.
import type { Dict } from '../es';

export const gps: Dict['gps'] = {
  detail: 'Check that it measures with the screen off',
  onlyPhone: 'This test only works in the phone app.',
  intro:
    'It checks whether the phone keeps measuring with the screen off, before building Running and Cycling. Walk outdoors for about 20 minutes.',
  steps: [
    'Also start another app that measures distance, to compare.',
    'Tap “Start”, turn the screen off and put the phone away.',
    'When you are back, tap “Finish” and take a screenshot of the result.',
  ],
  privacy:
    'It uses your location only during the test. It stays on this phone, outside your backups, and you can delete it afterwards.',
  start: 'Start',
  stop: 'Finish',
  again: 'Run another test',
  clear: 'Delete the test',
  notice: { title: 'GPS test running', body: 'Measuring your route. Tap to go back to the app.' },
  running: 'Measuring…',
  waiting: 'Looking for a signal. It is faster outdoors.',
  result: 'Result',
  distance: 'Distance',
  time: 'Time',
  points: 'GPS points',
  away: 'With the app off screen',
  gap: 'Longest time without points',
  delay: 'Longest delivery delay',
  accuracy: 'Typical error',
  problems: {
    permiso: "It can't measure without location permission. Allow it in the phone settings.",
    aproximada: 'The permission is set to “Approximate”. Change it to “Precise” in the phone settings.',
    apagado: 'Location is turned off on the phone. Turn it on and tap “Start” again.',
    error: (why) => `It could not start: ${why}`,
  },
};
