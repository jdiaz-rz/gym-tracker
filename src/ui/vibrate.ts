// Vibrar con la app abierta.
import { Platform, Vibration } from 'react-native';

import { iphonePattern } from '@/domain/vibration';
import { IPHONE } from '@/i18n/device';

/** Con el patrón de Android: espera, vibra, espera, vibra… */
export function vibrate(pattern: number[]) {
  try {
    Vibration.vibrate(IPHONE ? iphonePattern(pattern) : pattern);
  } catch {}
}

/** Un toque breve, al sostener el dedo. El iPhone solo sabe vibrar largo, y ahí molestaría. */
export function tick(ms = 20) {
  if (Platform.OS === 'android') Vibration.vibrate(ms);
}
