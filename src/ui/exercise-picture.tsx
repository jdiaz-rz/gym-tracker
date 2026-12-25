// La figura pequeña y quieta de un ejercicio, para reconocerlo en una lista. Es una imagen hecha desde el 3D: no usa el
// 3D ni depende de que esté prendido. Uno creado por la persona y sin dibujo muestra con qué se hace.
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { type Picture, listPictures } from '@/db/pictures';
import { drawingOf } from '@/domain/machine-3d';
import { useTheme } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { equipmentIcon } from '@/ui/equipment-shapes';
import { EXERCISE_PICTURES } from '@/ui/exercise-pictures';
import { Icon } from '@/ui/icon';

/** La figura de cada ejercicio según lo último que se hizo; null mientras carga. Se vuelve a leer al volver a la pantalla. */
export function usePictures(): Map<string, Picture> | null {
  const db = useSQLiteContext();
  const [pictures, setPictures] = useState<Map<string, Picture> | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      listPictures(db).then((p) => alive && setPictures(p));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return pictures;
}

export function ExercisePicture({
  of,
  size = 60,
  dim = false,
}: {
  /** Sin nada mientras carga: el cuadro ya ocupa su lugar y la lista no salta. */
  of: Picture | undefined;
  size?: number;
  /** Más apagada: el ejercicio ya se terminó, o se está editando otro. */
  dim?: boolean;
}) {
  const c = useTheme();
  const sex = useFigureSex();
  const picture = of && EXERCISE_PICTURES[drawingOf(of)]?.[sex];
  return (
    // El nombre va al lado: no se lee en voz alta.
    <View
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: 14,
        backgroundColor: c.surfaceRaised,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <View style={{ opacity: dim ? 0.6 : 1 }}>
        {picture ? (
          <Image source={picture} recyclingKey={`${of.like}${sex}`} style={{ width: size, height: size }} />
        ) : of ? (
          <Icon name={equipmentIcon[of.equipment]} size={size / 2} />
        ) : null}
      </View>
    </View>
  );
}
