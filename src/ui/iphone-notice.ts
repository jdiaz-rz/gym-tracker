// El aviso de una salida en el iPhone con la pantalla apagada: ahí no deja vibrar, así que se avisa con una notificación.
import * as Notifications from 'expo-notifications';

/** Siempre el mismo: el nuevo reemplaza al anterior. */
const ID = 'salida';

export function noticeNow(title: string, body: string) {
  Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title, body, sound: true },
    trigger: null,
  }).catch(() => undefined);
}

export function clearNotice() {
  Notifications.dismissNotificationAsync(ID).catch(() => undefined);
}
