import { withRepsMax, withRepsMin } from '../routine';

const range = (repsMin: number, repsMax: number) => ({ repsMin, repsMax });

describe('rango de repeticiones', () => {
  it('al mover el izquierdo, el derecho queda 2 más arriba', () => {
    expect(withRepsMin(range(6, 8), 7)).toEqual(range(7, 9));
    expect(withRepsMin(range(6, 7), 5)).toEqual(range(5, 7));
    expect(withRepsMin(range(10, 10), 11)).toEqual(range(11, 13));
  });
  it('si el espacio era mayor, se mantiene', () => {
    expect(withRepsMin(range(6, 9), 7)).toEqual(range(7, 10));
    expect(withRepsMin(range(6, 10), 5)).toEqual(range(5, 9));
  });
  it('el derecho se mueve solo y no baja del izquierdo', () => {
    expect(withRepsMax(range(6, 8), 9)).toEqual(range(6, 9));
    expect(withRepsMax(range(6, 7), 6)).toEqual(range(6, 6));
    expect(withRepsMax(range(6, 6), 5)).toEqual(range(6, 6));
  });
  it('nunca menos de 1 repetición, y ahí no cambia nada', () => {
    expect(withRepsMin(range(1, 1), 0)).toEqual(range(1, 1));
  });
});
