import { afterSaving, freeKey, newKey, warmKey } from '../set-draft';
import { warmupLoad } from '../warmup';

describe('peso del calentamiento', () => {
  it('la mitad y después tres cuartos', () => {
    expect([0, 1, 2].map((n) => warmupLoad(40, n, 2.5, null))).toEqual([20, 30, 30]);
  });
  it('se redondea a lo que se puede poner', () => {
    expect(warmupLoad(47.5, 0, 2.5, null)).toBe(25);
    expect(warmupLoad(47.5, 1, 2.5, null)).toBe(35);
  });
  it('con barra, nunca menos que la barra ni más que el peso de trabajo', () => {
    expect(warmupLoad(30, 0, 2.5, 20)).toBe(20);
    expect(warmupLoad(20, 0, 2.5, 20)).toBe(20);
    expect(warmupLoad(2.5, 1, 5, null)).toBe(2.5);
  });
  it('si solo se anotan los discos, la barra no cuenta', () => {
    expect(warmupLoad(10, 0, 2.5, 20)).toBe(5);
  });
});

describe('puestos sin guardar', () => {
  it('guardar un calentamiento no mueve las series, y al revés', () => {
    const drafts = [warmKey(0), warmKey(1), newKey(0)].map((key) => ({ key }));
    expect(afterSaving(drafts, warmKey(1), 0).map((d) => d.key)).toEqual([warmKey(1), newKey(0)]);
    expect(afterSaving(drafts, newKey(0), 0).map((d) => d.key)).toEqual([warmKey(0), warmKey(1)]);
  });
  it('una serie que llega guardada ocupa el primer puesto sin nada escrito', () => {
    const drafts = [newKey(0), newKey(1), warmKey(2)].map((key) => ({ key }));
    expect(freeKey(drafts, 0, newKey)).toBe(newKey(2));
    expect(freeKey(drafts, 0, warmKey)).toBe(warmKey(0));
  });
});
