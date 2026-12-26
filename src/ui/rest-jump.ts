// Lo que pasa solo al acabarse el descanso: ir a la hoja del ejercicio que sigue y cerrar el aviso. También abrir esa hoja al
// tocar la barra flotante.
import { router, useGlobalSearchParams, useSegments } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';

import { type Place, jumpAfterRest, sheetOf } from '@/domain/rest';

import { useRestTimer } from './rest-timer';

/** Lo que dura a la vista «Descanso terminado» cuando ya se está en lo que sigue: un poco más de lo que vibra. */
const DONE_MS = 5000;

function usePlace(): Place {
  const segments: string[] = useSegments();
  const { id } = useGlobalSearchParams<{ id?: string }>();
  if (segments[0] === 'sesion' && id) return { at: 'sheet', id };
  return { at: segments[0] === '(tabs)' && (segments[1] ?? 'index') === 'index' ? 'today' : 'other' };
}

/** Abre la hoja. Desde otra hoja la reemplaza, así «volver» sigue llevando a donde se estaba antes. */
export function useOpenSheet(): (id: string) => void {
  const place = usePlace();
  return (id) => {
    const href = { pathname: '/sesion/[id]', params: { id } } as const;
    if (place.at === 'sheet') router.replace(href);
    else router.push(href);
  };
}

/** Al acabarse el descanso pasa a la hoja que sigue (se decide una sola vez por descanso) y ahí el aviso se cierra solo. */
export function useRestEnd(): void {
  const { timer, remaining, stop } = useRestTimer();
  const place = usePlace();
  const open = useOpenSheet();
  const handled = useRef<number | null>(null);
  const endedAt = timer !== null && remaining === 0 ? timer.endsAt : null;
  const target = timer && endedAt !== null ? jumpAfterRest(timer, place) : null;
  useEffect(() => {
    if (endedAt === null || handled.current === endedAt) return;
    handled.current = endedAt;
    if (target) open(target);
  });

  const arrived = timer !== null && endedAt !== null && place.at === 'sheet' && place.id === sheetOf(timer);
  const close = useEffectEvent(stop);
  useEffect(() => {
    if (!arrived) return;
    let wait: ReturnType<typeof setTimeout> | undefined;
    // Con la app en segundo plano no se cierra: se llevaría la notificación antes de verla.
    const watch = (state?: string | null) => {
      clearTimeout(wait);
      if (state === 'active') wait = setTimeout(() => close(), DONE_MS);
    };
    watch(AppState.currentState);
    const sub = AppState.addEventListener('change', watch);
    return () => {
      clearTimeout(wait);
      sub.remove();
    };
  }, [arrived]);
}
