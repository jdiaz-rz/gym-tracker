// La foto del mapa de un cuadro, con su estado mientras llega. Guarda las últimas para no pedirlas otra vez.
import { useEffect, useState } from 'react';

import type { Frame } from '@/domain/map-frame';

import { drawMap } from './map-image';

const KEEP = 4;
/** La pieza del celular no avisa si se queda sin internet: pasado este tiempo se da por fallido. */
const WAIT_MS = 20_000;
const recent = new Map<string, string>();

const keyOf = (f: Frame, light: boolean) =>
  [light, f.lat.toFixed(6), f.lon.toFixed(6), f.zoom.toFixed(3), f.width, f.height].join();

async function getMap(frame: Frame, light: boolean): Promise<string> {
  const key = keyOf(frame, light);
  const known = recent.get(key);
  if (known) return known;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, no) => {
    timer = setTimeout(() => no(new Error('el mapa no llegó')), WAIT_MS);
  });
  try {
    const uri = await Promise.race([drawMap(frame, light), late]);
    recent.set(key, uri);
    if (recent.size > KEEP) recent.delete(recent.keys().next().value!);
    return uri;
  } finally {
    clearTimeout(timer);
  }
}

export type MapImage = { state: 'off' | 'loading' | 'failed'; uri: null } | { state: 'ready'; uri: string };

/** Con null no pide nada. `attempt` cambia para intentarlo otra vez; `light`, el mapa claro. */
export function useMapImage(frame: Frame | null, attempt = 0, light = false): MapImage {
  const key = frame ? `${keyOf(frame, light)}#${attempt}` : null;
  const [got, setGot] = useState<{ key: string; uri: string | null } | null>(null);
  useEffect(() => {
    if (!frame || !key) return;
    let alive = true;
    getMap(frame, light).then(
      (uri) => alive && setGot({ key, uri }),
      () => alive && setGot({ key, uri: null }),
    );
    return () => {
      alive = false;
    };
    // El cuadro se arma de nuevo en cada dibujo: lo que cuenta es su clave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!key) return { state: 'off', uri: null };
  if (got?.key !== key) return { state: 'loading', uri: null };
  return got.uri ? { state: 'ready', uri: got.uri } : { state: 'failed', uri: null };
}
