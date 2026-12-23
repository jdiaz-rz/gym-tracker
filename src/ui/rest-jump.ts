// Ir a la hoja del ejercicio que sigue: solo, al acabarse el descanso, o al tocar la barra flotante.
import { router, useGlobalSearchParams, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';

import { type Place, jumpAfterRest } from '@/domain/rest';

import { useRestTimer } from './rest-timer';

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

/** Al acabarse el descanso pasa a la hoja que sigue. Se decide una sola vez por descanso. */
export function useRestJump(): void {
  const { timer, remaining } = useRestTimer();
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
}
