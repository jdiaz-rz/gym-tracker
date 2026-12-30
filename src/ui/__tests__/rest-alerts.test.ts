// Los avisos del descanso en iPhone: se programan con lo que falta de verdad.
import type { RestTimer } from '@/domain/rest';

jest.mock('@/i18n/device', () => ({ IPHONE: true }));
jest.mock('../../../modules/rest-alarm', () => ({ RestAlarm: null }));
let mockAnswer: () => Promise<{ granted: boolean }>;
const mockSeconds: number[] = [];
jest.mock('expo-notifications', () => ({
  AndroidImportance: {},
  AndroidNotificationVisibility: {},
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
  setNotificationHandler: () => {},
  getPermissionsAsync: async () => ({ granted: false }),
  requestPermissionsAsync: () => mockAnswer(),
  scheduleNotificationAsync: async (n: { trigger: { seconds: number } }) => {
    mockSeconds.push(n.trigger.seconds);
    return `aviso-${mockSeconds.length}`;
  },
}));

const { scheduleRestAlerts } = jest.requireActual<typeof import('../rest-alerts')>('../rest-alerts');

test('si la persona se demora en dar el permiso, los avisos no llegan tarde', async () => {
  let now = 1_000_000;
  const clock = jest.spyOn(Date, 'now').mockImplementation(() => now);
  const timer = { endsAt: now + 30_000, durationSec: 30, scheduledExerciseId: 'a', next: null } as unknown as RestTimer;
  mockAnswer = async () => {
    now += 6000;
    return { granted: true };
  };
  await scheduleRestAlerts(timer, () => true, { warn: true, end: true, live: true });
  expect(mockSeconds).toEqual([14, 24]);
  clock.mockRestore();
});
