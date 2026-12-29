// Los ejercicios que cuenta la imagen: salen todos marcados y se quitan los que no se quieran.
import { useState } from 'react';
import { View } from 'react-native';

import type { GymImageData, GymItem } from '@/domain/gym-image-pick';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { PANEL, PanelTitle } from '@/ui/image-look';
import { Card, SmallButton, Txt } from '@/ui/primitives';
import { Chip } from '@/ui/segments';

/** Con más que estos, la lista empieza cerrada para no tapar lo demás. */
const OPEN_UP_TO = 8;

export function GymImageExercises({
  items,
  out,
  onChange,
  kind,
}: {
  items: GymItem[];
  out: ReadonlySet<string>;
  onChange: (out: ReadonlySet<string>) => void;
  kind: GymImageData['kind'];
}) {
  const t = useT();
  const k = t.gymImage;
  const [open, setOpen] = useState(items.length <= OPEN_UP_TO);
  const toggle = (id: string) => {
    const next = new Set(out);
    if (!next.delete(id)) next.add(id);
    onChange(next);
  };
  return (
    <Card style={PANEL}>
      <View style={{ gap: 2 }}>
        <PanelTitle title={k.exercises} />
        <Txt variant="small" muted>
          {k.picked(items.length - out.size, items.length)}
        </Txt>
      </View>
      {open ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {items.map((item) => (
              <Chip key={item.id} label={item.name} selected={!out.has(item.id)} onPress={() => toggle(item.id)} />
            ))}
          </View>
          <SmallButton
            title={out.size ? k.all : k.none}
            onPress={() => onChange(new Set(out.size ? [] : items.map((i) => i.id)))}
          />
        </>
      ) : (
        <SmallButton title={k.choose} onPress={() => setOpen(true)} />
      )}
      <Txt variant="small" muted>
        {{ dia: k.pickHint, mes: k.pickHintMonth, anio: k.pickHintYear }[kind]}
      </Txt>
    </Card>
  );
}
