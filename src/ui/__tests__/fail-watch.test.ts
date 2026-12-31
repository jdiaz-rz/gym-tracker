// Cuándo sale «No se pudo hacer» en el celular.
import { closeFailure, currentFailure, noteTouch, onAnyFailure, onUnhandled, watchFailures } from '@/ui/fail-watch';

type Handler = (error: unknown, isFatal?: boolean) => void;
let handler: Handler;
const usual = jest.fn();

beforeEach(() => {
  jest.useFakeTimers({ now: 1_000_000 });
  usual.mockClear();
  handler = usual;
  Object.assign(globalThis, {
    ErrorUtils: { getGlobalHandler: () => handler, setGlobalHandler: (next: Handler) => (handler = next) },
  });
  closeFailure();
});
afterEach(() => jest.useRealTimers());

test('un error al tocar algo se avisa, y al cerrarse la app vuelve lo de siempre', () => {
  const stop = watchFailures();
  handler(new Error('no hay espacio'), true);
  expect(currentFailure()).toEqual({ why: 'no hay espacio' });
  closeFailure();
  // Los que no la cierran siguen su camino.
  handler(new Error('otro'), false);
  expect(currentFailure()).toBeNull();
  expect(usual).toHaveBeenCalledWith(expect.any(Error), false);
  stop();
  expect(handler).toBe(usual);
});

test('en la app instalada un error al tocar no llega a lo que la cierra', () => {
  const dev = globalThis as unknown as { __DEV__: boolean };
  dev.__DEV__ = false;
  try {
    watchFailures();
    handler(new Error('x'), true);
    expect(usual).not.toHaveBeenCalled();
    expect(currentFailure()).toEqual({ why: 'x' });
  } finally {
    dev.__DEV__ = true;
  }
});

test('un guardado que falla se avisa solo si la persona acaba de tocar algo', () => {
  // El botón que esperaba se vuelve a encender siempre, se avise o no.
  const again = jest.fn();
  const stop = onAnyFailure(again);
  noteTouch();
  jest.advanceTimersByTime(20_000);
  onUnhandled(new Error('de fondo'));
  expect(currentFailure()).toBeNull();
  noteTouch();
  jest.advanceTimersByTime(3_000);
  onUnhandled('database is locked');
  expect(currentFailure()).toEqual({ why: 'database is locked' });
  expect(again).toHaveBeenCalledTimes(2);
  stop();
  onUnhandled('otra');
  expect(again).toHaveBeenCalledTimes(2);
});
