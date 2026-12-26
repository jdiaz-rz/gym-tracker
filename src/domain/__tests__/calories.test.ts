import { BY_BIKE, ON_FOOT, WALKING, effortAt, gymCalories, outingCalories, roundCalories } from '../calories';
import { OUTING_SPORTS } from '../sports';

const W70 = [{ date: '2026-12-01', kg: 70 }];
const outing = (km: number, min: number) => ({ date: '2026-12-20', distanceM: km * 1000, durationSec: min * 60 });
/** Series guardadas cada tantos segundos. */
const every = (sec: number, n: number) =>
  Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 20, 15) + i * sec * 1000).toISOString());

describe('calorías aproximadas', () => {
  it('a mayor velocidad nunca se gasta menos, y fuera de la tabla se queda en la punta', () => {
    for (const table of [ON_FOOT, WALKING, BY_BIKE]) {
      for (let i = 1; i < table.length; i++) {
        expect(table[i][0]).toBeGreaterThan(table[i - 1][0]);
        expect(table[i][1]).toBeGreaterThanOrEqual(table[i - 1][1]);
      }
      expect(effortAt(0.1, table)).toBe(table[0][1]);
      expect(effortAt(90, table)).toBe(table[table.length - 1][1]);
    }
    expect(effortAt(5, ON_FOOT)).toBe(3.8);
    expect(effortAt(5.5, ON_FOOT)).toBeCloseTo(4.3);
    // Despacio es lo mismo en Running y en Caminata; muy rápido, caminar gasta menos.
    expect(effortAt(5.5, WALKING)).toBe(effortAt(5.5, ON_FOOT));
    expect(effortAt(7.5, WALKING)).toBeLessThan(effortAt(7.5, ON_FOOT));
  });

  it('salidas de 70 kg: correr 5 km en 30 min, caminar 5 km en 1 h y 20 km en bici en 1 h', () => {
    // 10 km/h queda entre dos renglones de la tabla (9,3 y 10,5).
    expect(outingCalories(outing(5, 30), ON_FOOT, W70)).toBeCloseTo((9.433 - 1) * 70 * 0.5, 0);
    expect(roundCalories(outingCalories(outing(5, 60), ON_FOOT, W70)!)).toBe(200);
    expect(roundCalories(outingCalories(outing(20, 60), BY_BIKE, W70)!)).toBe(470);
  });

  it('sin peso o sin distancia no se inventan, y usa el peso de esa fecha', () => {
    expect(outingCalories(outing(5, 30), ON_FOOT, [])).toBeNull();
    expect(outingCalories({ ...outing(5, 30), distanceM: null }, ON_FOOT, W70)).toBeNull();
    expect(outingCalories(outing(5, 30), null, W70)).toBeNull();
    const later = [...W70, { date: '2026-12-21', kg: 140 }];
    expect(outingCalories(outing(5, 30), ON_FOOT, later)).toBe(outingCalories(outing(5, 30), ON_FOOT, W70));
  });

  it('gimnasio: una hora de 70 kg, contando los descansos', () => {
    expect(gymCalories(every(180, 21), 120, 70)).toEqual({ kcal: 175, guessed: false });
  });

  it('si todo se anotó junto, se calcula con las series y el descanso', () => {
    const { kcal, guessed } = gymCalories(every(10, 21), 120, 70)!;
    expect(guessed).toBe(true);
    // 21 series de 40 s y 20 descansos de 2 min: 54 min.
    expect(kcal).toBeCloseTo((2.5 * 70 * 54) / 60);
  });

  it('en biseries o descansando poco se va más rápido, y ese tiempo sí vale', () => {
    // Dos series seguidas y un descanso: 200 s cada dos.
    expect(gymCalories(every(100, 24), 120, 70)?.guessed).toBe(false);
    expect(gymCalories([], 120, 70)).toBeNull();
  });

  it('cada deporte que mide distancia tiene su tabla', () => {
    for (const s of OUTING_SPORTS) expect(s.effort.length).toBeGreaterThan(1);
  });
});
