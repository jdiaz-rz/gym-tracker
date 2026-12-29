import { applyFills, decodeAnswer, encodeAnswer, NO_ANSWER, proposeFill } from '../known-way';
import { type PathPoint, lostMinutes, paintPath, splitsOf } from '../outing-path';

// Caminos inventados, en medio del mar: metros al oriente y al norte de un punto cualquiera.
const NORTH = 111_195;
const EAST = NORTH * Math.cos((10 * Math.PI) / 180);
const place = (x: number, y: number) => ({ lat: 10 + y / NORTH, lon: -30 + x / EAST });

/** Un camino por esas esquinas a `speed` m/s, con un punto cada 10 m y corrido `off` metros, como lo da el GPS otro día. */
function walk(corners: [number, number][], speed = 1.4, off = 0): PathPoint[] {
  const points: PathPoint[] = [];
  let m = 0;
  corners.slice(1).forEach(([x, y], i) => {
    const [x0, y0] = corners[i];
    const length = Math.hypot(x - x0, y - y0);
    for (let d = i ? 10 : 0; d <= length; d += 10)
      points.push({
        sec: (m + d) / speed,
        m: m + d,
        ...place(x0 + ((x - x0) * d) / length + off, y0 + ((y - y0) * d) / length + off),
      });
    m += length;
  });
  return points;
}

/** Lo que guarda la app si se pierde la señal entre esos metros: sigue en línea recta. */
function lose(points: PathPoint[], from: number, to: number, extraSec = 0): PathPoint[] {
  const before = points.filter((p) => p.m <= from);
  const after = points.filter((p) => p.m >= to);
  const [a, b] = [before.at(-1)!, after[0]];
  const straight = Math.hypot((b.lat - a.lat) * NORTH, (b.lon - a.lon) * EAST);
  const less = b.m - a.m - straight;
  return [...before, ...after.map((p) => ({ ...p, m: p.m - less, sec: p.sec + extraSec }))];
}

const CORNERS: [number, number][] = [
  [0, 0],
  [500, 0],
  [500, 400],
  [1200, 400],
];
const known = { date: '2026-12-23', path: [walk(CORNERS, 1.3, 6)] };
const lost = [lose(walk(CORNERS), 300, 1100)];
const end = (path: PathPoint[][]) => path.at(-1)!.at(-1)!.m;

describe('completar con un camino conocido', () => {
  it('pone el camino que ya hizo, con sus esquinas y su distancia', () => {
    const found = proposeFill(lost, [], [known])!;
    expect(found.date).toBe('2026-12-23');
    expect(found.sec).toBeCloseTo(800 / 1.4, 0);
    expect(end(lost)).toBeLessThan(1500);
    const full = applyFills(lost, found.fills);
    expect(Math.abs(end(full) - 1600)).toBeLessThan(20);
    expect(end(full) - end(lost)).toBeCloseTo(found.extraM, 5);
    // Pasa por la esquina, que en línea recta se cortaba.
    const corner = place(500, 400);
    expect(
      Math.min(...full[0].map((p) => Math.abs(p.lat - corner.lat) * NORTH + Math.abs(p.lon - corner.lon) * EAST)),
    ).toBeLessThan(25);
    // Va siempre hacia adelante.
    full[0].slice(1).forEach((p, i) => {
      expect(p.m).toBeGreaterThanOrEqual(full[0][i].m);
      expect(p.sec).toBeGreaterThanOrEqual(full[0][i].sec);
    });
  });

  it('no propone nada si no perdió la señal, si no hay camino o si ese ya está puesto', () => {
    expect(proposeFill([walk(CORNERS)], [], [known])).toBeNull();
    expect(proposeFill(lost, [], [])).toBeNull();
    expect(proposeFill(lost, proposeFill(lost, [], [known])!.fills, [known])).toBeNull();
  });

  it('no sirve otra calle ni el mismo camino al revés', () => {
    const aside = { ...known, path: [walk(CORNERS, 1.3, 60)] };
    const back = { ...known, path: [walk([...CORNERS].reverse(), 1.3)] };
    expect(proposeFill(lost, [], [aside])).toBeNull();
    expect(proposeFill(lost, [], [back])).toBeNull();
  });

  it('el tiempo tiene que cuadrar: ni volando ni con una parada larga', () => {
    expect(proposeFill([lose(walk(CORNERS), 300, 1100, 120)], [], [known])).not.toBeNull();
    expect(proposeFill([lose(walk(CORNERS), 300, 1100, 900)], [], [known])).toBeNull();
    expect(proposeFill([lose(walk(CORNERS), 300, 1100, -300)], [], [known])).toBeNull();
  });

  it('si midió muy poco, usa el paso de la otra vez', () => {
    const almost = [lose(walk(CORNERS), 50, 1500)];
    expect(proposeFill(almost, [], [known])).not.toBeNull();
    expect(proposeFill([lose(walk(CORNERS, 4), 50, 1500)], [], [known])).toBeNull();
  });

  it('un camino que también se cortó ahí no sirve; en otra parte, sí', () => {
    expect(proposeFill(lost, [], [{ ...known, path: [lose(known.path[0], 600, 800)] }])).toBeNull();
    expect(proposeFill(lost, [], [{ ...known, path: [lose(known.path[0], 100, 200)] }])).not.toBeNull();
  });

  it('dando vueltas, escoge las vueltas que alcanza a dar en ese tiempo', () => {
    const lap: [number, number][] = [
      [0, 0],
      [100, 0],
      [100, 100],
      [0, 100],
    ];
    const laps = walk([...lap, ...lap, ...lap, ...lap, [0, 0]]);
    const found = proposeFill([lose(laps, 400, 1200)], [], [{ date: '2026-12-20', path: [laps] }])!;
    // Volvió al mismo punto: en línea recta no había avanzado nada.
    expect(found.extraM).toBeCloseTo(800, 0);
  });

  it('gana el que completa más huecos, y entre iguales el más nuevo', () => {
    const twice = [lose(lose(walk(CORNERS), 300, 600), 700, 950)];
    const half = { date: '2026-12-24', path: [known.path[0].filter((p) => p.m < 800)] };
    expect(proposeFill(twice, [], [half, known])).toMatchObject({ date: '2026-12-23', fills: [{}, {}] });
    expect(proposeFill(lost, [], [{ ...known, date: '2026-12-25' }, known])!.date).toBe('2026-12-25');
  });

  it('se dibuja punteado, dice de qué día es y no cuenta como rápido', () => {
    const full = applyFills(lost, proposeFill(lost, [], [known])!.fills);
    const pieces = paintPath(full);
    const gaps = pieces.filter((p) => p.gap);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ fast: false, from: '2026-12-23' });
    expect(gaps[0].points.length).toBeGreaterThan(50);
    expect(lostMinutes(pieces)).toBe(lostMinutes(paintPath(lost)));
    expect(splitsOf(full, 500).map((s) => !!s.filled)).toEqual([true, true, true, false]);
    expect(splitsOf([walk(CORNERS)], 500).some((s) => s.filled)).toBe(false);
  });

  it('lo respondido se guarda y se lee; si se daña, queda en línea recta', () => {
    const { fills } = proposeFill(lost, [], [known])!;
    const read = decodeAnswer(encodeAnswer({ no: false, fills }));
    expect(read).toMatchObject({ no: false, fills: [{ span: 0, date: '2026-12-23' }] });
    expect(end(applyFills(lost, read.fills))).toBeCloseTo(end(applyFills(lost, fills)), -1);
    for (const bad of [null, '', '{', '{"no":true}', '[]']) expect(decodeAnswer(bad)).toEqual(NO_ANSWER);
  });
});
