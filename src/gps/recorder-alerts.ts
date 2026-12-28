// Lo que avisa una salida mientras se graba, también con la pantalla apagada: vibra y, si se eligió, lo dice.
import { Platform, Vibration } from 'react-native';

import { speedNow } from '@/domain/live-track';
import { type NoticeText, outingNotice, splitNotice, targetNotice } from '@/domain/outing-notices';
import type { PlanAmount } from '@/domain/outing-plan';
import { isPaused, movingMs } from '@/domain/recording';
import { splitSpeech, targetSpeech } from '@/domain/spoken';
import { outingSport } from '@/domain/sports';
import { currentLang, texts } from '@/i18n';

import { type LiveOuting, RestAlarm } from '../../modules/rest-alarm';
import type { RecorderState } from './recorder';

const SPLIT_PATTERN = [0, 350, 150, 350];
/** Más larga, para distinguirla de la de cada kilómetro. */
const TARGET_PATTERN = [0, 600, 200, 600, 200, 600];
/** Cortas: una al pausar y dos al seguir. */
const PAUSE_PATTERN = [0, 220];
const RESUME_PATTERN = [0, 120, 120, 120];

function vibrate(pattern: number[]) {
  try {
    if (RestAlarm) RestAlarm.buzz(pattern);
    else Vibration.vibrate(pattern);
  } catch {}
}

function announce({ title, body }: NoticeText, pattern: number[]) {
  if (RestAlarm) RestAlarm.announce(texts().record.alert.channel, { at: 0, title, body, url: 'gym://grabar', pattern });
  else vibrate(pattern);
}

/** Lo dice en voz alta con la voz del celular o del navegador. Devuelve si pudo: puede no tener una en ese idioma. */
export async function say(text: string): Promise<boolean> {
  const lang = currentLang();
  try {
    if (RestAlarm) return await RestAlarm.say(text, lang);
    if (Platform.OS !== 'web' || !('speechSynthesis' in window)) return false;
    const phrase = new SpeechSynthesisUtterance(text);
    phrase.lang = lang;
    window.speechSynthesis.speak(phrase);
    return true;
  } catch {
    return false;
  }
}

/** Pone los números de ahora en el aviso fijo, que se ve en la pantalla bloqueada. El tiempo avanza solo. */
export function showOuting({ rec, live, target }: RecorderState) {
  if (!RestAlarm) return;
  const ms = movingMs(rec, Date.now());
  const now = { meters: live.meters, movingMs: ms, mps: speedNow(live, ms), paused: isPaused(rec), target };
  const notice: LiveOuting = { ...outingNotice(outingSport(rec.sport)!, now, texts()), url: 'gym://grabar' };
  try {
    RestAlarm.outing(JSON.stringify(notice));
  } catch {}
}

/** Se terminó o se descartó: el widget deja de decir que se graba. */
export function hideOuting() {
  try {
    RestAlarm?.outingEnded();
  } catch {}
}

/** Llegó a lo que tocaba hoy. Sigue grabando. */
export const announceTarget = (target: PlanAmount, sec: number) =>
  announce(targetNotice(target, sec, texts()), TARGET_PATTERN);

export const sayTarget = (target: PlanAmount) => say(targetSpeech(target, texts()));

export const announceSplit = ({ rec, live }: RecorderState) =>
  announce(splitNotice(outingSport(rec.sport)!, live.splits, texts()), SPLIT_PATTERN);

export const saySplit = ({ rec, live }: RecorderState) =>
  say(splitSpeech(outingSport(rec.sport)!, live.splits, texts()));

/** La app la pausó o la siguió sola. */
export function announcePause({ rec, voice }: RecorderState) {
  const paused = isPaused(rec);
  vibrate(paused ? PAUSE_PATTERN : RESUME_PATTERN);
  const k = texts().record.voice;
  if (voice) say(paused ? k.paused : k.resumed);
}
