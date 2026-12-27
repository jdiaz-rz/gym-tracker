// Lo que avisa una salida mientras se graba, también con la pantalla apagada: vibra y, si se eligió, lo dice.
import { Platform, Vibration } from 'react-native';

import { lastSplitSec } from '@/domain/live-track';
import type { PlanAmount } from '@/domain/outing-plan';
import { amountText } from '@/domain/outing-plan';
import { durationText, speedText } from '@/domain/outings';
import { isPaused } from '@/domain/recording';
import { splitSpeech, targetSpeech } from '@/domain/spoken';
import { outingSport } from '@/domain/sports';
import { currentLang, texts } from '@/i18n';

import { RestAlarm } from '../../modules/rest-alarm';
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

function announce(title: string, body: string, pattern: number[]) {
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

/** Llegó a lo que tocaba hoy. Sigue grabando. */
export function announceTarget(target: PlanAmount) {
  const t = texts();
  announce(t.plan.live.alert(amountText(target, t)), t.plan.live.alertBody, TARGET_PATTERN);
}

export const sayTarget = (target: PlanAmount) => say(targetSpeech(target, texts()));

export function announceSplit({ rec, live }: RecorderState) {
  const sport = outingSport(rec.sport)!;
  const sec = lastSplitSec(live) ?? 0;
  const t = texts();
  const speed = speedText({ durationSec: sec, distanceM: sport.splitM }, sport, t);
  const title = t.record.alert.title((live.splits.length * sport.splitM) / 1000);
  announce(title, speed ? `${durationText(sec)}, ${speed}` : durationText(sec), SPLIT_PATTERN);
}

export const saySplit = ({ rec, live }: RecorderState) =>
  say(splitSpeech(outingSport(rec.sport)!, live.splits, texts()));

/** La app la pausó o la siguió sola. */
export function announcePause({ rec, voice }: RecorderState) {
  const paused = isPaused(rec);
  vibrate(paused ? PAUSE_PATTERN : RESUME_PATTERN);
  const k = texts().record.voice;
  if (voice) say(paused ? k.paused : k.resumed);
}
