// Lo que dicen los avisos de una salida: cada kilómetro, al llegar a lo de hoy y el recordatorio. Funciones puras.
import type { Dict } from '@/i18n/es';

import { type PlanAmount, amountText } from './outing-plan';
import { durationText, speedText } from './outings';
import type { OutingSport } from './sports';

export type NoticeText = { title: string; body: string };

/** Menos de esto entre dos parciales es «al mismo ritmo»: el GPS no da para más. */
const SAME_SEC = 3;

/**
 * Al completar un parcial. En un kilómetro el tiempo y el ritmo son el mismo número, así que se compara con el anterior.
 * `splits`: ms al completar cada uno.
 */
export function splitNotice(sport: Pick<OutingSport, 'speed' | 'splitM'>, splits: number[], t: Dict): NoticeText {
  const k = t.record.alert;
  const n = splits.length;
  const at = (i: number) => (splits[i] ?? 0) / 1000;
  const sec = Math.round(at(n - 1) - at(n - 2));
  const km = (n * sport.splitM) / 1000;
  const time = durationText(sec);
  const title = sport.splitM === 1000 ? k.one(km, time) : k.many(km, sport.splitM / 1000, time);
  const lines: string[] = [];
  if (sport.speed === 'velocidad') {
    const speed = speedText({ durationSec: sec, distanceM: sport.splitM }, sport, t);
    if (speed) lines.push(k.speed(speed));
  } else if (n > 1) {
    const by = Math.round(at(n - 2) - at(n - 3)) - sec;
    const gap = Math.abs(by) < 60 ? `${Math.abs(by)} s` : durationText(Math.abs(by));
    lines.push(Math.abs(by) < SAME_SEC ? k.same : by > 0 ? k.faster(gap) : k.slower(gap));
  }
  // En el primero, lo que se lleva es lo que ya dice el título.
  if (n > 1) lines.push(k.total(durationText(Math.round(at(n - 1)))));
  return { title, body: lines.join(' ') || k.first };
}

/** Llegó a lo que tocaba hoy: `sec`, lo que lleva grabando. */
export function targetNotice(target: PlanAmount, sec: number, t: Dict): NoticeText {
  const k = t.plan.live;
  const body =
    target.distanceM === null ? k.going : `${t.record.alert.total(durationText(Math.round(sec)))} ${k.going}`;
  return { title: k.reached(amountText(target, t)), body };
}
