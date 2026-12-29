// El panel del dibujo y la foto en la ficha. Sin foto: el 3D con dos renglones debajo, para ponerla y para cambiar de
// dibujo. Con foto o ajustes: dos páginas, la foto primero.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { CATALOG_SEED } from '@/db/catalog-seed';
import { exerciseName } from '@/db/factory-names';
import type { MachineInfo } from '@/db/machine';
import { type Variant, isMachine } from '@/domain/catalog';
import { drawingOf, machine3D } from '@/domain/machine-3d';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { View3D } from '@/ui/machine-3d';
import { MachineCard } from '@/ui/machine-card';
import { Button, Card } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { LinkRow } from '@/ui/rows';

type Page = 'dibujo' | 'foto';

export function MachinePanel({ variant: v }: { variant: Variant }) {
  const k = useT().machine3d;
  const [info, setInfo] = useState<MachineInfo | null>(null);
  const [editing, setEditing] = useState(false);
  const [chosen, setChosen] = useState<Page | null>(null);
  const like = drawingOf(v);
  const machine = machine3D(like);
  const saved =
    info !== null &&
    (info.photo !== null || info.note !== '' || info.settings.some((s) => s.custom || s.level !== null));
  const paged = machine !== null && (saved || editing);
  const page: Page = !paged ? 'dibujo' : (chosen ?? (editing || info?.photo ? 'foto' : 'dibujo'));
  const from = CATALOG_SEED.find((e) => e.variants.some((x) => x.id === v.drawing));
  const change = () => router.push({ pathname: '/dibujo/[variante]', params: { variante: v.id } });
  // Con renglones al final el panel termina en ellos; con un botón o un texto lleva más aire.
  const endsInRow = page === 'dibujo' && (machine !== null || !saved) && !editing;

  return (
    <Card style={{ padding: space.lg, paddingBottom: endsInRow ? space.xs : space.lg }}>
      {paged ? (
        <View style={{ marginBottom: space.md }}>
          <Segments
            options={[
              { value: 'dibujo', label: k.tabs.drawing },
              { value: 'foto', label: info?.photo ? k.tabs.photo : k.tabs.settings },
            ]}
            value={page}
            onChange={setChosen}
          />
        </View>
      ) : null}
      {machine ? (
        info && page === 'dibujo' ? (
          <View style={{ marginBottom: 14 }}>
            <View3D key={like} like={like} machine={machine} info={info} inSheet={false} />
          </View>
        ) : null
      ) : (
        <View style={{ marginBottom: space.md }}>
          <Button kind="secondary" icon="cube" title={k.choice.pick} onPress={change} />
        </View>
      )}
      {page === 'foto' || !saved || !machine ? (
        <MachineCard
          boxed
          variantId={v.id}
          isMachine={isMachine(v.equipment)}
          onInfo={setInfo}
          onEditing={(on) => {
            setEditing(on);
            setChosen('foto');
          }}
        />
      ) : null}
      {machine && page === 'dibujo' ? (
        <LinkRow
          panel="abre"
          icon="cube"
          title={k.choice.change}
          detail={from && k.choice.from(exerciseName(from.id, from.name))}
          onPress={change}
        />
      ) : null}
    </Card>
  );
}
