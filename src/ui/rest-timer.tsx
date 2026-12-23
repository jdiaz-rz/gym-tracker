// Estado del temporizador de descanso, compartido por toda la app (la barra se ve en cualquier pantalla).
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getNormalRest, setNormalRest } from '@/db/rest';
import { getSetting, setSetting } from '@/db/settings';
import { setTodayRest } from '@/db/week';
import { localDate } from '@/domain/logging';
import {
  NORMAL_REST_SEC,
  type NextSet,
  type RestTimer,
  WARN_BEFORE_SEC,
  adjustTimer,
  clampRest,
  remainingSec,
  restFor,
  startTimer,
} from '@/domain/rest';
import type { ScheduledExercise } from '@/domain/routine';

import { cancelRestAlerts, scheduleRestAlerts, vibrateEnd, vibrateWarn } from './rest-alerts';

type RestTimerContext = {
  timer: RestTimer | null;
  /** Segundos que faltan (0 = terminado). */
  remaining: number;
  /** El descanso arranca también solo, al guardar una serie. El botón «Descansar» está siempre. */
  autostart: boolean;
  setAutostart: (on: boolean) => void;
  /** Descanso normal: el de los ejercicios que no tienen uno propio. */
  normal: number;
  setNormal: (sec: number) => Promise<void>;
  /**
   * `ex`: de quién es el descanso. `from`: la hoja desde donde se empieza. `next`: la serie que sigue. `briefSec`: una
   * pausa corta en vez del descanso.
   */
  start: (ex: ScheduledExercise, from: string, next: NextSet, briefSec?: number) => void;
  /** Suma o resta segundos al descanso en curso; el cambio vale solo hoy para ese ejercicio. */
  adjust: (deltaSec: number) => void;
  stop: () => void;
  /** Descanso de un ejercicio programado, con lo elegido en esta sesión de la app. */
  restOf: (ex: ScheduledExercise) => number;
  setRest: (scheduledExerciseId: string, sec: number) => Promise<void>;
  /** El panel de descanso de la hoja se está viendo: la barra flotante sobra. */
  panelInView: boolean;
  setPanelInView: (inView: boolean) => void;
  /** Vuelve a leer lo guardado: tras cambiar la rutina o importar una copia. */
  refresh: () => void;
};

const Ctx = createContext<RestTimerContext | null>(null);

export function useRestTimer(): RestTimerContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useRestTimer fuera de RestTimerProvider');
  return ctx;
}

export function RestTimerProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [timer, setTimer] = useState<RestTimer | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [autostart, setAutostartState] = useState(false);
  const [normal, setNormalState] = useState(NORMAL_REST_SEC);
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [panelInView, setPanelInView] = useState(false);
  const alertIds = useRef<string[]>([]);
  const phase = useRef<'running' | 'warned' | 'ended'>('running');

  const readSettings = useCallback(() => {
    getSetting(db, 'rest_autostart').then((v) => setAutostartState(v === '1'));
    getNormalRest(db).then(setNormalState);
  }, [db]);
  useEffect(readSettings, [readSettings]);

  // Reloj: avanza mientras haya un descanso y vibra al pasar por "quedan 10 s" y por el final.
  // Solo vibra si la app está abierta y el momento acaba de ocurrir; con la app en segundo plano avisan las notificaciones.
  useEffect(() => {
    if (!timer) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const left = (timer.endsAt - t) / 1000;
      const active = AppState.currentState === 'active';
      if (phase.current === 'running' && left <= WARN_BEFORE_SEC && left > WARN_BEFORE_SEC - 2) {
        phase.current = 'warned';
        if (active) vibrateWarn();
      }
      if (phase.current !== 'ended' && left <= 0) {
        phase.current = 'ended';
        if (active && left > -2) vibrateEnd();
      }
    }, 250);
    return () => clearInterval(id);
  }, [timer]);

  // Cada cambio cancela los avisos anteriores. Si un descanso cambia mientras se programan sus avisos,
  // los que lleguen tarde se cancelan al momento (la generación ya no coincide).
  const generation = useRef(0);
  const replaceAlerts = (next: RestTimer | null) => {
    const gen = ++generation.current;
    const old = alertIds.current;
    alertIds.current = [];
    cancelRestAlerts(old);
    if (!next) return;
    scheduleRestAlerts(next, Date.now(), () => gen === generation.current).then((ids) => {
      if (gen === generation.current) alertIds.current = ids;
      else if (ids.length) cancelRestAlerts(ids);
    });
  };

  // Lo elegido hoy se recuerda aquí al instante (la lista de hoy se relee al volver a cada pantalla).
  const key = (id: string) => `${localDate(new Date())}|${id}`;
  const restOf = (ex: ScheduledExercise) => overrides[key(ex.id)] ?? restFor(ex);

  /** Cambia el descanso de un ejercicio de la lista de hoy, solo hoy. */
  const setRest = (scheduledExerciseId: string, sec: number) => {
    const value = clampRest(sec);
    setOverrides((o) => ({ ...o, [key(scheduledExerciseId)]: value }));
    return setTodayRest(db, localDate(new Date()), scheduledExerciseId, value);
  };

  const begin = (next: RestTimer) => {
    phase.current = remainingSec(next, Date.now()) <= WARN_BEFORE_SEC ? 'warned' : 'running';
    setNow(Date.now());
    setTimer(next);
    replaceAlerts(next);
  };

  const value: RestTimerContext = {
    timer,
    remaining: timer ? remainingSec(timer, now) : 0,
    autostart,
    setAutostart: (on) => {
      setAutostartState(on);
      setSetting(db, 'rest_autostart', on ? '1' : '0');
    },
    normal,
    setNormal: (sec) => {
      setNormalState(clampRest(sec));
      return setNormalRest(db, sec);
    },
    start: (ex, from, next, briefSec) =>
      begin({ ...startTimer(briefSec ?? restOf(ex), ex.id, next, Date.now(), from), brief: briefSec !== undefined }),
    adjust: (deltaSec) => {
      if (!timer) return;
      const next = adjustTimer(timer, deltaSec);
      if (!next.brief) setRest(next.scheduledExerciseId, next.durationSec);
      begin(next);
    },
    stop: () => {
      setTimer(null);
      replaceAlerts(null);
    },
    restOf,
    setRest,
    panelInView,
    setPanelInView,
    refresh: () => {
      setOverrides({});
      readSettings();
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
