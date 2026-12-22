import { AppState } from 'react-native';

import { localDate } from '@/domain/logging';
import { watchToday } from '@/ui/use-today';

const MINUTE = 60_000;

describe('watchToday', () => {
  let back: (s: 'active' | 'background') => void;
  const remove = jest.fn();
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 31, 23, 58) });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, fn) => {
      back = fn as typeof back;
      return { remove } as never;
    });
  });
  afterEach(() => jest.useRealTimers());

  it('avisa a medianoche, no antes, y también la noche siguiente', () => {
    const days: string[] = [];
    const stop = watchToday(() => days.push(localDate(new Date())));
    jest.advanceTimersByTime(MINUTE);
    expect(days).toEqual([]);
    jest.advanceTimersByTime(MINUTE);
    expect(days).toEqual(['2027-01-01']);
    jest.advanceTimersByTime(24 * 60 * MINUTE);
    expect(days).toEqual(['2027-01-01', '2027-01-02']);
    stop();
  });

  it('avisa al volver a la app si la medianoche pasó con la app en segundo plano', () => {
    const days: string[] = [];
    const stop = watchToday(() => days.push(localDate(new Date())));
    jest.setSystemTime(new Date(2027, 0, 3, 8));
    back('background');
    expect(days).toEqual([]);
    back('active');
    expect(days).toEqual(['2027-01-03']);
    stop();
  });

  it('al cerrar la pantalla deja de avisar', () => {
    const onChange = jest.fn();
    watchToday(onChange)();
    jest.advanceTimersByTime(48 * 60 * MINUTE);
    expect(onChange).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });
});
