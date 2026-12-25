// En la ficha, debajo del 3D: de qué ejercicio es el dibujo, si se eligió otro, y el botón para cambiarlo.
import { router } from 'expo-router';
import { View } from 'react-native';

import { CATALOG_SEED } from '@/db/catalog-seed';
import { exerciseName } from '@/db/factory-names';
import type { Variant } from '@/domain/catalog';
import { drawingOf, machine3D } from '@/domain/machine-3d';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Button, SmallButton, Txt } from '@/ui/primitives';

export function DrawingChoice({ variant }: { variant: Variant }) {
  const k = useT().machine3d.choice;
  const open = () => router.push({ pathname: '/dibujo/[variante]', params: { variante: variant.id } });
  if (!machine3D(drawingOf(variant))) return <Button kind="secondary" icon="cube" title={k.pick} onPress={open} />;
  const from = CATALOG_SEED.find((e) => e.variants.some((v) => v.id === variant.drawing));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <SmallButton title={k.change} onPress={open} />
      {from ? (
        <Txt variant="small" muted style={{ flex: 1 }}>
          {k.from(exerciseName(from.id, from.name))}
        </Txt>
      ) : null}
    </View>
  );
}
