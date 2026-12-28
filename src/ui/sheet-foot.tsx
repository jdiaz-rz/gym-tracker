// Partes quietas de la hoja de un ejercicio: qué peso se anota y, al final, la máquina, las molestias y la ficha.
import { router } from 'expo-router';
import { View } from 'react-native';

import { type Exercise, type Variant, isAssisted, isMachine } from '@/domain/catalog';
import { drawingOf } from '@/domain/machine-3d';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space } from '@/theme';
import { MachineBlock } from '@/ui/machine-3d';
import { Txt } from '@/ui/primitives';
import { LinkRow } from '@/ui/rows';

function loadHint(variant: Variant, t: Dict): string | null {
  const k = t.session.sheet;
  if (isAssisted(variant)) return t.assisted.loadHint;
  if (variant.equipment === 'peso_corporal') return k.loadBodyweight;
  if (variant.dumbbellPair) return k.loadDumbbell;
  return variant.equipment === 'barra' || variant.equipment === 'barra_ez' ? k.loadBarbell : null;
}

export function LoadHint({ exerciseId, variant }: { exerciseId: string; variant: Variant }) {
  const t = useT();
  const twoSided = exerciseId === 'plancha-lateral';
  const text = [twoSided ? t.session.hold.perSide : null, loadHint(variant, t)].filter(Boolean).join(' ');
  return text ? (
    <Txt variant="small" muted style={{ marginTop: space.lg }}>
      {text}
    </Txt>
  ) : null;
}

export function SheetFoot({ exercise, variant }: { exercise: Exercise; variant: Variant }) {
  const t = useT();
  return (
    <View style={{ marginTop: 30 }}>
      <MachineBlock
        key={variant.id}
        variantId={variant.id}
        like={drawingOf(variant)}
        isMachine={isMachine(variant.equipment)}
      />
      <LinkRow
        wide
        icon="discomfort"
        title={t.discomfort.sheet.hurts}
        onPress={() => router.push({ pathname: '/molestia', params: { ejercicio: exercise.id } })}
      />
      <LinkRow
        wide
        icon="card"
        title={t.session.sheet.sheetOf(exercise.name, t.labels.equipment[variant.equipment])}
        onPress={() => router.push({ pathname: '/ejercicio/[id]', params: { id: exercise.id, variante: variant.id } })}
      />
    </View>
  );
}
