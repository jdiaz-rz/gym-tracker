// Lo que se puede cambiar de la imagen de una salida: fondo, tamaño, datos, colores y las puntas del recorrido.
import { useState } from 'react';
import { View } from 'react-native';

import { type ImageBack, type ImageLook, type ImageShape, type ImageStat, changeBack } from '@/domain/outing-image';
import { useT } from '@/i18n';
import { MAP } from '@/map/provider';
import { space, useTheme } from '@/theme';
import { ColorChoice } from '@/ui/color-choice';
import { useMapNote } from '@/ui/map-parts';
import { Icon, type IconName } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';
import { Chip, Segments } from '@/ui/segments';
import { SettingRow } from '@/ui/setting-rows';

const BACKS: ImageBack[] = MAP ? ['mapa', 'negro', 'transparente'] : ['negro', 'transparente'];
const SHAPES: ImageShape[] = ['historia', 'cuadrada'];
const STATS: ImageStat[] = ['km', 'speed', 'time', 'climb'];

export function ImageLookEditor({
  look,
  onChange,
  speedLabel,
  hasClimb,
  hidden,
  hiddenMeters,
  onHidden,
}: {
  look: ImageLook;
  onChange: (look: ImageLook) => void;
  /** «Ritmo» o «Velocidad»; null si la salida no lo tiene. */
  speedLabel: string | null;
  hasClimb: boolean;
  hidden: boolean;
  hiddenMeters: number;
  onHidden: (on: boolean) => void;
}) {
  const { image: k, record, level } = useT();
  const route = record.route;
  const note = useMapNote();
  const [part, setPart] = useState<'lineColor' | 'textColor'>('lineColor');
  const shown = STATS.filter((id) => (id === 'climb' ? hasClimb : id !== 'speed' || speedLabel !== null));
  const nameOf = (id: ImageStat) => (id === 'speed' ? speedLabel! : id === 'climb' ? route.climb : k.stats[id]);
  return (
    <View style={{ marginTop: space.xl, gap: space.sm }}>
      <Card style={PANEL}>
        <PanelTitle icon="map" title={k.back.title} />
        <Segments
          options={BACKS.map((value) => ({ value, label: k.back[value] }))}
          value={look.back}
          onChange={(back) => onChange(changeBack(look, { back }))}
        />
        {look.back === 'mapa' ? (
          <>
            <Txt variant="small" muted>
              {note}
            </Txt>
            <SettingRow
              icon="light"
              title={k.map.light}
              tight
              on={look.lightMap}
              onPress={() => onChange(changeBack(look, { lightMap: !look.lightMap }))}
            />
          </>
        ) : null}
        <Line />
        <PanelTitle icon="shape" title={k.shape.title} />
        <Segments
          options={SHAPES.map((value) => ({ value, label: k.shape[value] }))}
          value={look.shape}
          onChange={(shape) => onChange({ ...look, shape })}
        />
      </Card>

      <Card style={PANEL}>
        <PanelTitle icon="drop" title={k.color.title} />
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

      <Card style={[PANEL, { paddingBottom: 6 }]}>
        <PanelTitle title={k.stats.title} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {shown.map((id) => (
            <Chip
              key={id}
              label={nameOf(id)}
              selected={look.stats[id]}
              onPress={() => onChange({ ...look, stats: { ...look.stats, [id]: !look.stats[id] } })}
            />
          ))}
        </View>
        <Line tight />
        <SettingRow
          icon="level"
          title={level.onImage}
          detail={level.onImageHint}
          on={look.level}
          onPress={() => onChange({ ...look, level: !look.level })}
        />
        <SettingRow
          icon="lock"
          title={k.hide.title}
          detail={hidden ? k.hide.detail(hiddenMeters) : k.hide.off}
          on={hidden}
          onPress={() => onHidden(!hidden)}
        />
      </Card>
    </View>
  );
}

export const PANEL = { paddingHorizontal: space.lg, paddingVertical: 18, gap: space.md } as const;

export function PanelTitle({ icon, title }: { icon?: IconName; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {icon ? <Icon name={icon} size={24} /> : null}
      <Txt accessibilityRole="header" variant="subheading">
        {title}
      </Txt>
    </View>
  );
}

/** `tight`: lo que sigue ya trae su propio aire. */
export function Line({ tight }: { tight?: boolean }) {
  const c = useTheme();
  return <View style={{ height: 1, marginTop: 6, marginBottom: tight ? -space.md : 6, backgroundColor: c.border }} />;
}
