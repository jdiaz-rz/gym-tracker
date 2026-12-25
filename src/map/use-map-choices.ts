// Si se ven las calles y si el mapa va claro. Lo comparten el dibujo de la salida y el mapa en grande.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { type MapChoices, getMapChoices, saveMapLight, saveMapOn } from '@/db/outings';
import { type Palette, palettes, useTheme } from '@/theme';

import { MAP } from './provider';

export function useMapChoices() {
  const db = useSQLiteContext();
  const c = useTheme();
  const [saved, setSaved] = useState<MapChoices>({ on: false, light: null });
  // Cada vez que se vuelve a la pantalla: en la otra se pudo cambiar.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      if (MAP) getMapChoices(db).then((choices) => alive && setSaved(choices));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  const light = saved.light ?? c.light;
  // Sin las calles es solo un dibujo de la app, y va como el resto.
  const colors: Palette = saved.on ? palettes[light ? 'light' : 'dark'] : c;
  return {
    on: saved.on,
    /** Como la app hasta que la persona elija otra cosa. */
    light,
    /** Los colores de lo que va encima del mapa. */
    colors,
    setOn: (on: boolean) => {
      setSaved((s) => ({ ...s, on }));
      saveMapOn(db, on);
    },
    setLight: (value: boolean) => {
      setSaved((s) => ({ ...s, light: value }));
      saveMapLight(db, value);
    },
  };
}
