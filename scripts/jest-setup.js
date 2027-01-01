// Las pruebas viven en diciembre de 2026: así las fechas sin año no cambian de texto con el tiempo.
/* global jest */
jest.mock('@/domain/clock', () => ({ now: () => new Date(2026, 11, 21) }));
// Las pruebas son de Android, el celular principal; las de iPhone lo dicen aparte (`iphone.test.ts`).
jest.mock('@/i18n/device', () => ({ IPHONE: false, ACCOUNTS: true }));
jest.mock('@/ui/iphone/cards', () => ({ CARDS: null }));
// La nube de las pruebas no existe: nunca se habla con el servidor de verdad.
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://nube.invalid';
process.env.EXPO_PUBLIC_SUPABASE_KEY = 'publica';
