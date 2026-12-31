// Lo que avisa una salida mientras se graba, también con la pantalla apagada: vibra y, si se eligió, lo dice.
import { AppState, Platform } from 'react-native';

import { legAmount, legName, legNow, legsOf } from '@/domain/intervals';
import { speedNow } from '@/domain/live-track';
import { type NoticeText, outingNotice, splitNotice, targetNotice } from '@/domain/outing-notices';
import type { PlanAmount } from '@/domain/outing-plan';
import { isPaused, movingMs } from '@/domain/recording';
import { legSpeech, splitSpeech, targetSpeech } from '@/domain/spoken';
import { outingSport } from '@/domain/sports';
import { currentLang, texts } from '@/i18n';
import { IPHONE } from '@/i18n/device';
import { clearNotice, noticeNow } from '@/ui/iphone-notice';
import { hideOutingCard, showOutingCard } from '@/ui/iphone/outing-card';
import { noteOuting } from '@/ui/iphone/widgets';
import { vibrate as vibrateOpen } from '@/ui/vibrate';

import { type LiveOuting, RestAlarm } from '../../modules/rest-alarm';
import { Voice } from '../../modules/voice';
import type { RecorderState } from './recorder';

const SPLIT_PATTERN = [0, 350, 150, 350];
/** Más larga, para distinguirla de la de cada kilómetro. */
const TARGET_PATTERN = [0, 600, 200, 600, 200, 600];
/** Rápido: cinco golpes seguidos. Suave: uno solo y largo. Se distinguen sin mirar. */
const FAST_PATTERN = [0, 160, 90, 160, 90, 160, 90, 160, 90, 160];
const EASY_PATTERN = [0, 1100];
/** Cortas: una al pausar y dos al seguir. */
const PAUSE_PATTERN = [0, 220];
const RESUME_PATTERN = [0, 120, 120, 120];

function vibrate(pattern: number[]) {
  try {
    if (RestAlarm) RestAlarm.buzz(pattern);
    else vibrateOpen(pattern);
  } catch {}
}

function announce({ title, body }: NoticeText, pattern: number[]) {
  if (RestAlarm) RestAlarm.announce(texts().record.alert.channel, { at: 0, title, body, url: 'gym://grabar', pattern });
  else if (IPHONE && AppState.currentState !== 'active') noticeNow(title, body);
  else vibrate(pattern);
}

export const CAN_SPEAK = !IPHONE || Voice !== null;
/** Con la app por fuera, el iPhone también suena al avisar: la voz espera a que termine. En segundos. */
const AFTER_NOTICE = 1;

/** Lo dice en voz alta con la voz del celular o del navegador. Devuelve si pudo: puede no tener una en ese idioma. */
export async function say(text: string): Promise<boolean> {
  const lang = currentLang();
  try {
    if (RestAlarm) return await RestAlarm.say(text, lang);
    if (Voice) return await Voice.say(text, lang, AppState.currentState === 'active' ? 0 : AFTER_NOTICE);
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
export function showOuting({ rec, live, target, intervals, ends }: RecorderState) {
  if (!RestAlarm && !IPHONE) return;
  const ms = movingMs(rec, Date.now());
  const at = intervals && legNow(legsOf(intervals), ends, { ms, m: live.meters });
  const leg = at && { name: legName(at.leg, intervals.reps, texts()), left: at.left, part: at.part };
  const now = {
    meters: live.meters,
    movingMs: ms,
    mps: speedNow(live, ms),
    paused: isPaused(rec),
    target,
    leg,
    splits: live.splits,
  };
  const sport = { ...outingSport(rec.sport)!, id: rec.sport };
  if (!RestAlarm) {
    noteOuting({ sport, at: Date.now(), movingMs: ms, paused: now.paused, splits: live.splits, target });
    return showOutingCard(sport, now, now.paused ? rec.pauses.at(-1)!.from : null);
  }
  const notice: LiveOuting = { ...outingNotice(sport, now, texts()), url: 'gym://grabar' };
  try {
    RestAlarm.outing(JSON.stringify(notice));
  } catch {}
}

/** Se terminó o se descartó: el widget deja de decir que se graba. */
export function hideOuting() {
  if (IPHONE) clearNotice();
  noteOuting(null);
  hideOutingCard();
  try {
    RestAlarm?.outingEnded();
  } catch {}
}

/** Llegó a lo que tocaba hoy. Sigue grabando. */
export const announceTarget = (target: PlanAmount, sec: number) =>
  announce(targetNotice(target, sec, texts()), TARGET_PATTERN);

export const sayTarget = (target: PlanAmount) => say(targetSpeech(target, texts()));

/** Empezó otro tramo de los intervalos, o se acabaron. */
export function announceLeg({ intervals, ends, voice }: RecorderState) {
  if (!intervals) return;
  const t = texts();
  const leg = legsOf(intervals)[ends.length];
  if (!leg) {
    announce({ title: t.intervals.done, body: t.intervals.doneWhat }, TARGET_PATTERN);
    if (voice) say(t.intervals.voice.done);
    return;
  }
  const title = legName(leg, intervals.reps, t);
  announce({ title, body: legAmount(leg.amount, t) }, leg.kind === 'rapido' ? FAST_PATTERN : EASY_PATTERN);
  if (voice) say(legSpeech(leg, intervals.reps, t));
}

export const announceSplit = ({ rec, live }: RecorderState) =>
  announce(splitNotice(outingSport(rec.sport)!, live.splits, texts()), SPLIT_PATTERN);

export const saySplit = ({ rec, live }: RecorderState) =>
  say(splitSpeech(outingSport(rec.sport)!, live.splits, texts()));

/** La app la pausó o la siguió sola. */
export function announcePause({ rec, voice }: RecorderState) {
  const paused = isPaused(rec);
  const k = texts().record.voice;
  if (IPHONE && AppState.currentState !== 'active') noticeNow(paused ? k.paused : k.resumed, '');
  else vibrate(paused ? PAUSE_PATTERN : RESUME_PATTERN);
  if (voice) say(paused ? k.paused : k.resumed);
}
