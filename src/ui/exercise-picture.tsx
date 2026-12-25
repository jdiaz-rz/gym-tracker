// La figura pequeña y quieta de un ejercicio, para reconocerlo en una lista. Es una imagen hecha desde el 3D: no usa el
// 3D ni depende de que esté prendido. Uno creado por la persona y sin dibujo muestra con qué se hace.
import { Image } from 'expo-image';
import { View } from 'react-native';

import type { ExerciseSummary } from '@/db/catalog';
import { drawingOf } from '@/domain/machine-3d';
import { useTheme } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { equipmentIcon } from '@/ui/equipment-shapes';
import { EXERCISE_PICTURES } from '@/ui/exercise-pictures';
import { Icon } from '@/ui/icon';

const SIZE = 60;

export function ExercisePicture({ of: { like, drawing, equipment } }: { of: ExerciseSummary['picture'] }) {
  const c = useTheme();
  const sex = useFigureSex();
  const picture = EXERCISE_PICTURES[drawingOf({ like, drawing })]?.[sex];
  return (
    // El nombre va al lado: no se lee en voz alta.
    <View
      aria-hidden
      style={{
        width: SIZE,
        height: SIZE,
        borderRadius: 14,
        backgroundColor: c.surfaceRaised,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {picture ? (
        <Image source={picture} recyclingKey={`${like}${sex}`} style={{ width: SIZE, height: SIZE }} />
      ) : (
        <Icon name={equipmentIcon[equipment]} size={30} />
      )}
    </View>
  );
}
