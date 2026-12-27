// Ejercicios que se miden por tiempo (plancha, colgarse…): sus series guardan segundos donde las demás guardan
// repeticiones. Funciones puras.
import { formatClock } from './rest';

/** Con lo que se agrega un ejercicio que no estaba en el día. */
export const REPS_DEFAULTS = { sets: 3, repsMin: 8, repsMax: 12 } as const;
export const TIME_DEFAULTS = { sets: 3, repsMin: 30, repsMax: 60 } as const;
export const defaultsFor = (timed: boolean | undefined) => (timed ? TIME_DEFAULTS : REPS_DEFAULTS);

/** Lo que suma cada toque de − o + a un tiempo. */
export const TIME_STEP = 5;
/** Lo que se propone sumar cuando todas las series llegan al tope. */
export const TIME_RAISE = 10;
/** Segundos para ponerse en posición antes de contar. */
export const READY_SEC = 5;
/** Lo más largo que se puede anotar: una hora. */
const MAX_SEC = 3600;

/**
 * Lee el tiempo de una serie: "1:15" (o "1.15" y "1,15", que son las teclas que trae el teclado de números)
 * son minutos y segundos; un número solo son segundos. Inválido → null.
 */
export function parseHold(text: string): number | null {
  const t = text.trim();
  const clock = /^(\d{1,2})[:.,](\d{2})$/.exec(t);
  const sec = clock
    ? Number(clock[2]) < 60
      ? Number(clock[1]) * 60 + Number(clock[2])
      : null
    : /^\d+$/.test(t)
      ? Number(t)
      : null;
  return sec !== null && sec >= 1 && sec <= MAX_SEC ? sec : null;
}

/** El tiempo escrito, puesto siempre igual ("75" → "1:15"); si no se entiende, tal cual. */
export function holdText(text: string): string {
  const sec = parseHold(text);
  return sec === null ? text : formatClock(sec);
}

/** Botones − y +: con el campo vacío, el primer toque pone `hint`; después van de a `step` segundos. */
export function stepHold(text: string, hint: number, sign: number, step = TIME_STEP): string {
  const now = parseHold(text);
  if (now === null) return formatClock(hint);
  const least = Math.min(now, step);
  return formatClock(Math.min(MAX_SEC, Math.max(least, now + sign * step)));
}

/** El tiempo como se muestra en grande: «0:42» es «42», y desde un minuto queda «1:15». */
export const bareHold = (text: string): string => /^0:(\d\d)$/.exec(text)?.[1].replace(/^0(?=\d)/, '') ?? text;

/** "45 s" (con espacio que no se parte entre renglones), y desde un minuto y medio "2:00": como se dice un tiempo en una frase. */
export const formatSeconds = (sec: number): string => (sec <= 90 ? `${sec}\u00a0s` : formatClock(sec));

/** "30–60 s"; si pasa de minuto y medio, "1:00–2:00". */
export function formatTimeRange(min: number, max: number): string {
  if (min === max) return formatSeconds(min);
  return max <= 90 ? `${min}–${max}\u00a0s` : `${formatClock(min)}–${formatClock(max)}`;
}

/** En qué va una serie por tiempo: poniéndose en posición, o contando. */
export type Hold = { phase: 'listo'; left: number } | { phase: 'cuenta'; sec: number };

/** `startedAt`: cuándo se tocó Empezar, en milisegundos. */
export function holdAt(startedAt: number, now: number): Hold {
  const passed = (now - startedAt) / 1000;
  if (passed < READY_SEC) return { phase: 'listo', left: Math.ceil(READY_SEC - passed) };
  return { phase: 'cuenta', sec: Math.floor(passed - READY_SEC) };
}
