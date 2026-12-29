import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

import { TEXTURES, TONES } from '../image-scenes';
import { type Gain, gainsOf, levelOf, levelUpOn, pointsOf, weekPoints } from '../level';
import { BODY_TINTS, REWARDS, frameOf, nextReward, openTone, rewardsBetween, sceneLevel } from '../level-rewards';
import { addDays } from '../week';

const MONDAY = '2026-11-02';
const day = (n: number) => addDays(MONDAY, n);
const GOALS = [{ from: '0000-01-01', days: 3 }];
const gains = (gym: number[], outings: number[] = [], more: Partial<Parameters<typeof gainsOf>[0]> = {}) =>
  gainsOf({ gym: gym.map(day), outings: outings.map(day), goals: GOALS, earned: [], today: day(27), ...more });
const count = (all: Gain[], kind: Gain['kind']) => all.filter((g) => g.kind === kind).length;

describe('los puntos', () => {
  it('suman por día y por llegar a la meta, no por cuántas series o salidas', () => {
    expect(pointsOf(gains([0, 0, 2]))).toBe(20);
    expect(gains([0, 2, 4])).toContainEqual({ date: day(4), kind: 'semana' });
    expect(pointsOf(gains([0, 2, 4]))).toBe(50);
  });

  it('la meta se cumple con días de cualquier deporte, y un día con los dos vale por los dos', () => {
    const all = gains([0], [0, 1, 3]);
    expect(weekPoints(all, MONDAY)).toEqual({ gym: 10, salida: 30, semana: 20, logro: 0 });
  });

  it('entrenar los siete días no da más que seis', () => {
    const six = gains([0, 1, 2, 3, 4, 5]);
    expect(pointsOf(gains([0, 1, 2, 3, 4, 5, 6], [6]))).toBe(pointsOf(six));
    // La semana siguiente vuelve a empezar.
    expect(count(gains([0, 1, 2, 3, 4, 5, 6, 7]), 'gym')).toBe(7);
  });

  it('descansar no quita, y cuentan los logros pero no lo que tenga fecha futura', () => {
    const before = pointsOf(gains([0, 2, 4], [], { today: day(5) }));
    expect(pointsOf(gains([0, 2, 4], [], { today: day(300) }))).toBe(before);
    expect(pointsOf(gains([0, 2, 4], [], { earned: [{ date: day(4) }, { date: day(99) }] }))).toBe(before + 30);
    expect(pointsOf(gains([0, 50]))).toBe(10);
  });
});

describe('el nivel', () => {
  it('empieza en 1 y cada uno pide un poco más', () => {
    expect(levelOf(0)).toEqual({ level: 1, into: 0, cost: 50 });
    expect(levelOf(49).level).toBe(1);
    expect(levelOf(50)).toEqual({ level: 2, into: 0, cost: 60 });
    expect(levelOf(115)).toEqual({ level: 3, into: 5, cost: 70 });
    // Cuatro días por semana sin contar logros: el 10 en unos tres meses y el 20 antes del año.
    expect(levelOf(13.5 * 60).level).toBe(10);
    expect(levelOf(52 * 60).level).toBeGreaterThanOrEqual(20);
  });

  it('dice el día en que se subió, también si se saltó uno', () => {
    const all = gains([0, 2, 4, 7]);
    expect(levelUpOn(all, day(4))).toEqual({ from: 1, to: 2 });
    expect(levelUpOn(all, day(2))).toBeNull();
    const many = gains([0], [], { earned: Array.from({ length: 5 }, () => ({ date: day(0) })) });
    expect(levelUpOn(many, day(0))).toEqual({ from: 1, to: 3 });
  });
});

describe('lo que se gana', () => {
  it('va en orden, una cosa por nivel, y la insignia cambia justo cuando se dice', () => {
    const levels = REWARDS.map((r) => r.level);
    expect(levels).toEqual([...new Set(levels)].sort((a, b) => a - b));
    for (const r of REWARDS) if (r.kind === 'insignia') expect(frameOf(r.level)).toBe(frameOf(r.level - 1) + 1);
    expect(frameOf(200)).toBe(5);
    expect(frameOf(9)).toBe(0);
    // Un título por insignia, en los dos idiomas.
    const badges = REWARDS.filter((r) => r.kind === 'insignia').length;
    for (const { level } of [es, en]) expect([level.titles.length, level.titlesHer.length]).toEqual([badges, badges]);
    expect(rewardsBetween(2, 5).map((r) => r.level)).toEqual([3, 5]);
    expect(nextReward(6)?.level).toBe(7);
    expect(nextReward(50)).toBeNull();
  });

  it('todos los colores y fondos nuevos se pueden ganar, y los de siempre siguen libres', () => {
    expect(REWARDS.flatMap((r) => (r.kind === 'cuerpo' ? [r.tint] : [])).sort()).toEqual(
      Object.keys(BODY_TINTS).sort(),
    );
    expect(TEXTURES.filter((x) => TONES.some((tone) => sceneLevel(x, tone) === 0))).toEqual(['angulos']);
    expect(REWARDS.flatMap((r) => (r.kind === 'figura' ? [r.tone] : [])).sort()).toEqual([...TONES].sort());
    for (const x of TEXTURES.slice(1)) {
      const levels = TONES.map((tone) => sceneLevel(x, tone));
      expect(levels).toEqual([...new Set(levels)].sort((a, b) => a - b));
    }
  });

  it('al cambiar de textura se queda el tono si ya se ganó en ella', () => {
    expect(openTone('angulos', 'blanco', 1)).toBe('blanco');
    expect(openTone('discos', 'blanco', 6)).toBe('negro');
    expect(openTone('discos', 'gris', 6)).toBe('gris');
    expect(openTone('rayos', 'negro', 6)).toBeNull();
  });
});
