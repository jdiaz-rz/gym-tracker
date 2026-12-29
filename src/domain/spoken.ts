// Lo que la app dice en voz alta en una salida, con las unidades completas para que se entienda. Funciones puras.
import type { Dict } from '@/i18n/es';

import { type Leg, legName } from './intervals';
import type { PlanAmount } from './outing-plan';
import type { OutingSport } from './sports';

const number = (n: number, digits: number, t: Dict) =>
  String(Math.round(n * 10 ** digits) / 10 ** digits).replace('.', t.common.decimal);

/** "1 hora, 2 minutos y 5 segundos". Lo que es cero no se dice. */
export function spokenTime(sec: number, t: Dict): string {
  const k = t.record.voice;
  const whole = Math.max(0, Math.round(sec));
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor((whole % 3600) / 60), whole % 60];
  const parts = [h ? k.hours(h) : '', m ? k.minutes(m) : '', s || !whole ? k.seconds(s) : ''].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} ${k.and} ${parts.at(-1)}` : parts[0];
}

/** Al completar un parcial: la distancia, el tiempo total y qué tan rápido fue ese pedazo. `splits`: ms al completar cada uno. */
export function splitSpeech(sport: Pick<OutingSport, 'speed' | 'splitM'>, splits: number[], t: Dict): string {
  const k = t.record.voice;
  const total = (splits.at(-1) ?? 0) / 1000;
  const last = total - (splits.at(-2) ?? 0) / 1000;
  const lines = [k.distance(number((splits.length * sport.splitM) / 1000, 2, t)), k.time(spokenTime(total, t))];
  if (sport.speed === 'velocidad' && last > 0) lines.push(k.speed(number((sport.splitM / last) * 3.6, 1, t)));
  // El primero es igual al tiempo total: no se repite.
  else if (sport.speed === 'ritmo' && splits.length > 1)
    lines.push(k.pace(spokenTime((last * 1000) / sport.splitM, t)));
  return lines.map((l) => `${l}.`).join(' ');
}

/** Al empezar un tramo: "Rápido 3 de 6: 400 metros." */
export function legSpeech(leg: Leg, reps: number, t: Dict): string {
  const { distanceM, durationSec } = leg.amount;
  const amount =
    distanceM === null
      ? spokenTime(durationSec, t)
      : distanceM < 1000
        ? t.intervals.voice.meters(distanceM)
        : t.record.voice.distance(number(distanceM / 1000, 2, t));
  return t.intervals.voice.leg(legName(leg, reps, t), amount);
}

export function targetSpeech(v: PlanAmount, t: Dict): string {
  const k = t.record.voice;
  return k.target(v.distanceM === null ? spokenTime(v.durationSec, t) : k.distance(number(v.distanceM / 1000, 2, t)));
}
