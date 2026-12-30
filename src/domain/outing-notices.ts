// Lo que dicen los avisos de una salida: cada kilómetro, al llegar a lo de hoy y el recordatorio. Funciones puras.
import type { Dict } from '@/i18n/es';

import { legAmount } from './intervals';
import { type PlanAmount, amountText } from './outing-plan';
import { targetProgress } from './outing-reminder';
import { distanceText, durationText, speedParts, speedText } from './outings';
import type { OutingSport } from './sports';

export type NoticeText = { title: string; body: string };

/** Menos de esto entre dos parciales es «al mismo ritmo»: el GPS no da para más. */
const SAME_SEC = 3;
/** Los parciales que caben en el widget más grande. */
const SPLITS_SHOWN = 3;
/** Con menos recorrido, el ritmo de toda la salida no dice nada. */
const SHORT_M = 50;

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

/** Lo que lleva una salida mientras se graba. `mps`: lo rápido que va ahora, o null si está quieto. */
export type Going = {
  meters: number;
  movingMs: number;
  mps: number | null;
  paused: boolean;
  target: PlanAmount | null;
  /** El tramo de los intervalos en que va. */
  leg?: { name: string; left: PlanAmount; part: number } | null;
  /** ms al completar cada parcial. */
  splits?: number[];
};

/** Los últimos parciales, con lo rápido que fue cada uno: «5:24 / Km 1». */
export function lastSplits(sport: Pick<OutingSport, 'speed' | 'splitM'>, splits: number[], t: Dict) {
  const k = t.widget.outing.live;
  const km = sport.splitM / 1000;
  const from = Math.max(splits.length - SPLITS_SHOWN, 0);
  return {
    label: k.each(km, sport.speed === 'velocidad' ? 'km/h' : ''),
    list: splits.slice(from).map((ms, i) => {
      const n = from + i;
      const durationSec = Math.round((ms - (splits[n - 1] ?? 0)) / 1000);
      const speed = speedParts({ durationSec, distanceM: sport.splitM }, sport, t);
      return { n: speed?.value ?? durationText(durationSec), unit: k.km((n + 1) * km) };
    }),
  };
}

/** Lo que falta para lo de hoy, en número y palabra: "580 m" y "te faltan". */
function leftOf(target: PlanAmount, { meters, movingMs }: Going, t: Dict): [string, string] {
  const k = t.widget.outing.live;
  const left =
    target.distanceM === null
      ? Math.ceil((target.durationSec * 1000 - movingMs) / 60_000)
      : Math.max(target.distanceM - meters, 0);
  if (left <= 0) return [k.reached, k.reachedOf];
  if (target.distanceM === null) return [`${left} min`, k.left];
  return [left < 1000 ? `${Math.ceil(left / 10) * 10} m` : distanceText(left, t), k.left];
}

/** Lo que dicen los widgets de Hoy y Tu salida mientras se graba, en pedazos para cada tamaño. */
function liveWidget(sport: Pick<OutingSport, 'id' | 'speed' | 'splitM'>, now: Going, time: string, t: Dict) {
  const k = t.widget.outing.live;
  const { meters, movingMs, paused, mps, target } = now;
  // Quieto o en pausa no hay ritmo de ahora: se dice el de toda la salida.
  const run =
    mps && !paused ? { distanceM: 1000, durationSec: 1000 / mps } : { distanceM: meters, durationSec: movingMs / 1000 };
  const pace = run.distanceM < SHORT_M ? null : speedParts(run, sport, t);
  return {
    icon: sport.id,
    amount: (meters / 1000).toFixed(2).replace('.', t.common.decimal),
    unit: 'km',
    clock: time,
    small: paused ? t.record.going.paused : k.recording(time),
    /** Cada número con lo que es: el tiempo, el ritmo y lo que falta. */
    timeUnit: k.time,
    pace: pace?.value ?? '',
    paceUnit: pace?.long ?? '',
    paceShort: pace?.short ?? '',
    left: target ? leftOf(target, now, t) : ['', ''],
    splits: lastSplits(sport, now.splits ?? [], t),
  };
}

/** El aviso fijo de la salida (`LiveOuting` de `modules/rest-alarm`). En pausa el tiempo va escrito: no avanza. */
export function outingNotice(sport: Pick<OutingSport, 'id' | 'speed' | 'splitM'>, now: Going, t: Dict) {
  const k = t.record.going;
  const { meters, movingMs, paused, target, leg } = now;
  const speed = !paused && now.mps && speedText({ distanceM: 1000, durationSec: 1000 / now.mps }, sport, t);
  const time = paused ? durationText(Math.floor(movingMs / 1000)) : '%s';
  const km = (meters / 1000).toFixed(2).replace('.', t.common.decimal);
  return {
    channel: k.channel,
    label: paused ? k.paused : k.recording,
    amount: `${km} km`,
    line: speed ? k.line(speed, time) : k.time(time),
    movingMs,
    running: !paused,
    body: leg ? k.leg(leg.name, legAmount(leg.left, t)) : target ? `${t.plan.due}: ${amountText(target, t)}` : '',
    /** Cuánto lleva del tramo o de lo que toca hoy, de 0 a 1. */
    part: leg ? leg.part : target ? targetProgress(target, meters, movingMs, t).part : undefined,
    widget: liveWidget(sport, now, time, t),
  };
}

/** Llegó a lo que tocaba hoy: `sec`, lo que lleva grabando. */
export function targetNotice(target: PlanAmount, sec: number, t: Dict): NoticeText {
  const k = t.plan.live;
  const body =
    target.distanceM === null ? k.going : `${t.record.alert.total(durationText(Math.round(sec)))} ${k.going}`;
  return { title: k.reached(amountText(target, t)), body };
}
