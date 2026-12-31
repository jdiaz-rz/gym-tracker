// La app y el celular, para el mensaje de «Contar un problema». Sin nombre del dueño ni números que lo identifiquen.
import Constants from 'expo-constants';
import * as Device from 'expo-device';

import type { Phone } from '@/domain/problem';

export const APP_VERSION = Constants.expoConfig?.version ?? '0.0.0';

const joined = (...parts: (string | null)[]) => parts.filter(Boolean).join(' ') || null;

export function thisPhone(language: string): Phone {
  const app = Constants.expoConfig;
  return {
    version: APP_VERSION,
    built: (app?.extra?.built as string | undefined) ?? null,
    model: joined(Device.brand, Device.modelName),
    system: joined(Device.osName, Device.osVersion),
    language,
  };
}
