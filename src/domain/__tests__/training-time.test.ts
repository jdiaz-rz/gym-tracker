import { trainingFor } from '../training-time';

it('cuenta los meses completos y las semanas que sobran', () => {
  expect(trainingFor('2026-07-07', '2026-12-28')).toEqual({ months: 5, weeks: 3 });
  expect(trainingFor('2026-12-28', '2026-12-28')).toEqual({ months: 0, weeks: 0 });
  expect(trainingFor('2026-12-14', '2026-12-28')).toEqual({ months: 0, weeks: 2 });
  expect(trainingFor('2025-12-28', '2026-12-28')).toEqual({ months: 12, weeks: 0 });
});

it('en un mes más corto vale su último día', () => {
  expect(trainingFor('2026-01-31', '2026-02-28')).toEqual({ months: 1, weeks: 0 });
});
