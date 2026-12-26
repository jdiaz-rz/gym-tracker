// Texts for the map under the route and the image to share.
import type { Dict } from '../es';

export const image: Dict['image'] = {
  map: {
    title: 'Show the map',
    streets: 'Streets',
    light: 'Light map',
    detail: (name, where) =>
      `The background comes from ${name} (${where}). Your route is not sent, but they can tell which area you look at.`,
    streetsNote: (name, where, live) =>
      `With streets on, the background comes from ${name} (${where}). Your route is not sent, but they can tell which area ${live ? 'you are in' : 'you look at'}.`,
    loading: 'Loading the map…',
    failed: 'The map could not be loaded. Check your internet.',
    retry: 'Try again',
  },
  create: 'Create image',
  title: 'Image',
  preview: 'Image preview',
  missing: 'This outing has no route.',
  back: { title: 'Background', mapa: 'Map', negro: 'Black', transparente: 'Transparent' },
  clear: 'The squares are not in the image. Use it on top of one of your photos.',
  shape: { title: 'Size', historia: 'Vertical', cuadrada: 'Square' },
  stats: { title: 'Data', km: 'Distance', time: 'Time' },
  hide: {
    title: 'Hide start and end',
    detail: (m) => `Removes ${m} meters at each end, so it does not show where you live. The distance stays the same.`,
    off: 'The image shows where you started and where you finished.',
    empty: 'The route is too short: with the ends hidden there is no line left.',
  },
  color: {
    title: 'Colors',
    text: 'Text',
    line: 'Line',
    other: 'Another color',
    tone: 'Hue',
    light: 'Lightness',
    names: {
      white: 'White',
      gray: 'Gray',
      black: 'Black',
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      blue: 'Blue',
      purple: 'Purple',
      pink: 'Pink',
    },
  },
  save: 'Save to phone',
  download: 'Download',
  share: 'Share',
  saved: 'Saved to your gallery, in the Fortka folder.',
  downloaded: 'Image downloaded.',
  failed: (why) => `The image could not be created: ${why}`,
};
