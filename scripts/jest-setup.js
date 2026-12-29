// Las pruebas viven en diciembre de 2026: así las fechas sin año no cambian de texto con el tiempo.
/* global jest */
jest.mock('@/domain/clock', () => ({ now: () => new Date(2026, 11, 21) }));
