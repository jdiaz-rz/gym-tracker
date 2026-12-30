// Las pruebas viven en diciembre de 2026: así las fechas sin año no cambian de texto con el tiempo.
/* global jest */
jest.mock('@/domain/clock', () => ({ now: () => new Date(2026, 11, 21) }));
// Las pruebas son de Android, el celular principal; las de iPhone lo dicen aparte (`iphone.test.ts`).
jest.mock('@/i18n/device', () => ({ IPHONE: false }));
jest.mock('@/ui/iphone/cards', () => ({ CARDS: null }));
