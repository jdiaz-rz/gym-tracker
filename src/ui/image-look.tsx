// Lo que se puede cambiar de la imagen de una salida: fondo, tamaño, datos, colores y las puntas del recorrido.
import { useState } from 'react';
import { View } from 'react-native';

import type { ImageBack, ImageLook, ImageShape, ImageStat } from '@/domain/outing-image';
import { useT } from '@/i18n';
import { MAP } from '@/map/provider';
import { space } from '@/theme';
import { ColorChoice } from '@/ui/color-choice';
import { useMapNote } from '@/ui/map-parts';
import { Card, Chip, SectionLabel, Segments, Txt } from '@/ui/primitives';
import { SwitchRow } from '@/ui/rows';

const BACKS: ImageBack[] = MAP ? ['mapa', 'negro', 'transparente'] : ['negro', 'transparente'];
const SHAPES: ImageShape[] = ['historia', 'cuadrada'];
const STATS: ImageStat[] = ['km', 'speed', 'time'];

export function ImageLookEditor({
  look,
  onChange,
  speedLabel,
  hidden,
  hiddenMeters,
  onHidden,
}: {
  look: ImageLook;
  onChange: (look: ImageLook) => void;
  speedLabel: string;
  hidden: boolean;
  hiddenMeters: number;
  onHidden: (on: boolean) => void;
}) {
  const k = useT().image;
  const note = useMapNote();
  const [part, setPart] = useState<'lineColor' | 'textColor'>('lineColor');
  const panel = { padding: space.lg, gap: space.md };
  return (
    <>
      <SectionLabel>{k.back.title}</SectionLabel>
      <Card style={panel}>
        <Segments
          options={BACKS.map((value) => ({ value, label: k.back[value] }))}
          value={look.back}
          onChange={(back) => onChange({ ...look, back })}
        />
        {look.back === 'mapa' ? (
          <Txt variant="small" muted>
            {note}
          </Txt>
        ) : null}
      </Card>

      <SectionLabel>{k.color.title}</SectionLabel>
      <Card style={panel}>
        <Segments
          options={[
            { value: 'lineColor', label: k.color.line },
            { value: 'textColor', label: k.color.text },
          ]}
          value={part}
          onChange={setPart}
        />
        <ColorChoice key={part} value={look[part]} onChange={(hex) => onChange({ ...look, [part]: hex })} />
      </Card>

      <SectionLabel>{k.stats.title}</SectionLabel>
      <Card style={panel}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {STATS.map((id) => (
            <Chip
              key={id}
              label={id === 'speed' ? speedLabel : k.stats[id]}
              selected={look.stats[id]}
              onPress={() => onChange({ ...look, stats: { ...look.stats, [id]: !look.stats[id] } })}
            />
          ))}
        </View>
      </Card>

      <SectionLabel>{k.shape.title}</SectionLabel>
      <Card style={panel}>
        <Segments
          options={SHAPES.map((value) => ({ value, label: k.shape[value] }))}
          value={look.shape}
          onChange={(shape) => onChange({ ...look, shape })}
        />
      </Card>

      <SectionLabel>{k.hide.section}</SectionLabel>
      <Card style={panel}>
        <SwitchRow
          title={k.hide.title}
          detail={hidden ? k.hide.detail(hiddenMeters) : k.hide.off}
          value={hidden}
          onChange={onHidden}
        />
      </Card>
    </>
  );
}
