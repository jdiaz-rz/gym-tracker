// Los números de una salida que se está grabando, que avanzan solos mientras se ve la pantalla.
import { useEffect, useState } from 'react';

import { speedNow } from '@/domain/live-track';
import { speedText } from '@/domain/outings';
import { isPaused, movingMs } from '@/domain/recording';
import { outingSport } from '@/domain/sports';
import type { RecorderState } from '@/gps/recorder';
import { useT } from '@/i18n';

/** Sin puntos por este rato, se avisa que no hay señal. */
const LOST_MS = 20_000;
export const NO_NUMBER = '—';

/** La hora, que avanza sola mientras se ve la pantalla. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function useLiveNumbers({ rec, live, lastAt }: RecorderState) {
  const t = useT();
  const k = t.record;
  const now = useNow();
  const sport = outingSport(rec.sport)!;
  const paused = isPaused(rec);
  const ms = movingMs(rec, Math.max(now, rec.startedAt));
  const mps = paused ? null : speedNow(live, ms);
  const signal = paused
    ? null
    : lastAt === null
      ? k.signal.searching
      : now - lastAt > LOST_MS && now - (rec.pauses.at(-1)?.to ?? 0) > LOST_MS
        ? k.signal.lost
        : null;
  return {
    sport,
    paused,
    ms,
    sec: Math.floor(ms / 1000),
    // Siempre con dos decimales, para que el número no salte de ancho.
    km: (live.meters / 1000).toFixed(2).replace('.', t.common.decimal),
    /** Lo rápido que va en este momento, dicho como un kilómetro a ese paso. */
    speed: (mps && speedText({ distanceM: 1000, durationSec: 1000 / mps }, sport, t)) || NO_NUMBER,
    signal,
  };
}
