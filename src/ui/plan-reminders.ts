// El recordatorio del plan de salidas: notificaciones programadas para las próximas semanas, que se rehacen cada vez que
// cambia el plan, se anota una salida o se abre la app. En la web no hay.
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { getOutingPlan, getPlanChanges, getReminder } from '@/db/outing-plan';
import { listOutings, saveSport } from '@/db/outings';
import { localDate } from '@/domain/logging';
import { whatText } from '@/domain/outing-plan';
import { upcomingReminders } from '@/domain/outing-reminder';
import { OUTING_SPORTS, outingSport } from '@/domain/sports';
import { addDays, weekStartOf } from '@/domain/week';
import { texts } from '@/i18n';
import { setSport } from '@/ui/current-sport';

export const CAN_REMIND = Platform.OS !== 'web';
const CHANNEL = 'plan-salidas';
const PREFIX = 'plan-salidas-';

/** Pide el permiso de notificaciones, si falta. */
export async function askReminders(): Promise<boolean> {
  if (!CAN_REMIND) return false;
  // En Android el canal debe existir antes de pedirlo.
  await prepareChannel();
  if ((await Notifications.getPermissionsAsync()).granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function prepareChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: texts().plan.reminder.channel,
    importance: AndroidImportance.DEFAULT,
  });
}

/** Rehacer va en fila: dos a la vez dejarían avisos repetidos. */
let queue: Promise<void> = Promise.resolve();
export function syncReminders(db: SQLiteDatabase): Promise<void> {
  if (!CAN_REMIND) return Promise.resolve();
  queue = queue.then(() => sync(db)).catch(() => undefined);
  return queue;
}

async function sync(db: SQLiteDatabase) {
  const now = new Date();
  const date = localDate(now);
  const monday = weekStartOf(date);
  const old = await Notifications.getAllScheduledNotificationsAsync();
  for (const { identifier } of old)
    if (identifier.startsWith(PREFIX)) await Notifications.cancelScheduledNotificationAsync(identifier);
  for (const { id: sport } of OUTING_SPORTS) {
    const at = await getReminder(db, sport);
    if (!at) continue;
    await prepareChannel();
    const [plan, changes, outings] = await Promise.all([
      getOutingPlan(db, sport),
      getPlanChanges(db, sport, date),
      listOutings(db, sport, monday, addDays(monday, 6)),
    ]);
    const t = texts();
    const clock = { date, hour: now.getHours(), minute: now.getMinutes() };
    for (const r of upcomingReminders(plan, changes, outings, at, clock)) {
      const [y, m, d] = r.date.split('-').map(Number);
      await Notifications.scheduleNotificationAsync({
        identifier: `${PREFIX}${sport}-${r.date}`,
        content: {
          title: t.plan.reminder.title(t.sports.names[sport], whatText(r.values, t)),
          body: t.plan.kindNotes[r.values.kind],
          data: { deporte: sport },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(y, m - 1, d, at.hour, at.minute),
          channelId: CHANNEL,
        },
      });
    }
  }
}

/** Al abrir la app rehace los avisos y, si se tocó uno, abre Registrar en su deporte. */
export function useReminders() {
  const db = useSQLiteContext();
  useEffect(() => {
    if (!CAN_REMIND) return;
    syncReminders(db);
    const open = (response: Notifications.NotificationResponse | null) => {
      const sport = outingSport(response?.notification.request.content.data?.deporte as string | undefined);
      if (!response?.notification.request.identifier.startsWith(PREFIX) || !sport) return;
      Notifications.clearLastNotificationResponse();
      setSport(sport.id);
      saveSport(db, sport.id);
      router.navigate('/registrar');
    };
    open(Notifications.getLastNotificationResponse());
    const listener = Notifications.addNotificationResponseReceivedListener(open);
    return () => listener.remove();
  }, [db]);
}
