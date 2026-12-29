import { byLikeness, fitsOuting, guessSport, readGpx } from '../gpx';

const START = Date.UTC(2026, 11, 26, 22, 0, 0);
/** Un lugar inventado, en medio del mar. Cada punto queda unos 1,4 m al norte del anterior por segundo. */
const point = (sec: number, m: number, extra = '') =>
  `<trkpt lat="${10 + m / 111_195}" lon="-30.5"><ele>${100 + m / 20}</ele><time>${new Date(START + sec * 1000).toISOString()}</time>${extra}</trkpt>`;
const walk = (from: number, to: number, m0 = 0) =>
  Array.from({ length: (to - from) / 5 + 1 }, (_, i) => point(from + i * 5, m0 + i * 7)).join('\n');
const gpx = (...segments: string[]) =>
  `<?xml version="1.0"?><gpx version="1.1"><metadata><time>2020-01-01T00:00:00Z</time></metadata><trk>${segments
    .map((s) => `<trkseg>${s}</trkseg>`)
    .join('')}</trk></gpx>`;
const read = (text: string) => {
  const r = readGpx(text);
  if (!r.ok) throw new Error(r.problem);
  return r.route;
};

it('mide la distancia, el tiempo, la subida y a qué hora fue', () => {
  const r = read(gpx(walk(0, 1000)));
  expect(r).toMatchObject({ startedAt: START, endedAt: START + 1_000_000, durationSec: 1000 });
  expect(Math.abs(r.distanceM - 1400)).toBeLessThan(15);
  expect(r.climbM).toBeGreaterThan(50);
  expect(r.path).toHaveLength(1);
  expect(r.path[0].at(-1)!.sec).toBe(1000);
});

it('un rato quieto o un tramo aparte es una pausa: no cuenta el tiempo', () => {
  const still = read(gpx(walk(0, 500) + walk(800, 1300, 700)));
  expect(still.durationSec).toBe(1000);
  expect(still.path).toHaveLength(2);
  expect(still.path[1][0].sec).toBe(500);
  const apart = read(gpx(walk(800, 1300, 700), walk(0, 500)));
  expect(apart).toMatchObject({ durationSec: 1000, startedAt: START, endedAt: START + 1_300_000 });
});

it('sin señal un rato, pero avanzando, sigue siendo el mismo tramo', () => {
  const r = read(gpx(walk(0, 500) + walk(700, 1200, 980)));
  expect(r.path).toHaveLength(1);
  expect(r.durationSec).toBe(1200);
});

it('entiende otras formas de escribirlo', () => {
  const odd = gpx(walk(0, 300))
    .replaceAll('trkpt', 'g:trkpt')
    .replaceAll('trkseg', 'g:trkseg')
    .replaceAll('"', "'")
    .replaceAll('.000Z', '');
  expect(read(odd)).toMatchObject({ startedAt: START, durationSec: 300 });
});

it('dice por qué no sirve', () => {
  expect(readGpx('{"app":"gym"}')).toEqual({ ok: false, problem: 'formato' });
  expect(readGpx(gpx())).toEqual({ ok: false, problem: 'vacio' });
  expect(readGpx(gpx(walk(0, 10)))).toEqual({ ok: false, problem: 'vacio' });
  expect(readGpx(gpx('<trkpt lat="200" lon="x"><time>ayer</time></trkpt>'.repeat(9)))).toEqual({
    ok: false,
    problem: 'vacio',
  });
  expect(readGpx(gpx(walk(0, 500).replace(/<time>.*?<\/time>/g, '')))).toEqual({ ok: false, problem: 'hora' });
});

it('un archivo dañado y muy largo no traba la app', () => {
  const from = Date.now();
  readGpx(`<gpx><trkseg>${'<trkpt lat="1" lon="1"><time>'.repeat(200_000)}`);
  expect(Date.now() - from).toBeLessThan(3000);
});

it('reconoce la salida por el día y la distancia', () => {
  const r = read(gpx(walk(0, 1000)));
  const o = { date: r.date, distanceM: 1500, durationSec: 5000 };
  expect(fitsOuting(r, o)).toBe(true);
  expect(fitsOuting(r, { ...o, date: '2026-12-01' })).toBe(false);
  expect(fitsOuting(r, { ...o, distanceM: 5000 })).toBe(false);
  expect(fitsOuting(r, { ...o, distanceM: null, durationSec: 1100 })).toBe(true);
  const list = [{ ...o, distanceM: 5000 }, { ...o, distanceM: null, durationSec: 1000 }, o];
  expect(byLikeness(r, list).map((x) => x.distanceM)).toEqual([null, 1500, 5000]);
});

it('propone el deporte por lo rápido que fue', () => {
  expect(guessSport({ distanceM: 5000, durationSec: 3600 })).toBe('caminata');
  expect(guessSport({ distanceM: 10_000, durationSec: 3600 })).toBe('running');
  expect(guessSport({ distanceM: 25_000, durationSec: 3600 })).toBe('ciclismo');
});
