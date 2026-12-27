// Lo que se puede cambiar de la imagen de un entreno o de un mes: fondo, tamaño, colores y datos.
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import type { GymLook, GymStat } from '@/domain/gym-image';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { ColorChoice } from '@/ui/color-choice';
import { Line, PANEL, PanelTitle } from '@/ui/image-look';
import { Card, Chip, Segments, Txt } from '@/ui/primitives';

export function GymLookEditor({
  look,
  onChange,
  stats,
  month,
  exercises,
}: {
  look: GymLook;
  onChange: (look: GymLook) => void;
  /** Los datos que hay para mostrar. */
  stats: GymStat[];
  month: boolean;
  /** Para elegir qué ejercicios cuentan, entre el tamaño y los datos. */
  exercises: ReactNode;
}) {
  const t = useT();
  const k = t.image;
  // Con la lista completa ya salen los de los récords: ese botón no cambiaría nada.
  const all = look.weight === 'movidos' && stats.includes('list') && look.stats.list;
  const shown = stats.filter((id) => id !== 'records' || !all);
  const [part, setPart] = useState<'bodyColor' | 'textColor'>('bodyColor');
  return (
    <View style={{ marginTop: space.xl, gap: space.sm }}>
      <Card style={PANEL}>
        <PanelTitle icon="gallery" title={k.back.title} />
        <Segments
          options={(['negro', 'transparente'] as const).map((value) => ({ value, label: k.back[value] }))}
          value={look.back}
          onChange={(back) => onChange({ ...look, back })}
        />
        <Line />
        <PanelTitle icon="shape" title={k.shape.title} />
        <Segments
          options={(['historia', 'cuadrada'] as const).map((value) => ({ value, label: k.shape[value] }))}
          value={look.shape}
          onChange={(shape) => onChange({ ...look, shape })}
        />
      </Card>

      {exercises}

      <Card style={PANEL}>
        <PanelTitle title={t.gymImage.weight.title} />
        <Segments
          options={(['movidos', 'maximo'] as const).map((value) => ({ value, label: t.gymImage.weight[value] }))}
          value={look.weight}
          onChange={(weight) => onChange({ ...look, weight })}
        />
        <Txt variant="small" muted>
          {t.gymImage.weightHint[look.weight]}
        </Txt>
        <Line />
        <PanelTitle title={k.stats.title} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {shown.map((id) => (
            <Chip
              key={id}
              label={month && id === 'records' ? t.month.risen : t.gymImage.chips[id]}
              selected={look.stats[id]}
              onPress={() => onChange({ ...look, stats: { ...look.stats, [id]: !look.stats[id] } })}
            />
          ))}
        </View>
        <Txt variant="small" muted>
          {t.gymImage.note}
        </Txt>
      </Card>

      <Card style={PANEL}>
        <PanelTitle icon="drop" title={k.color.title} />
        <Segments
          options={[
            { value: 'bodyColor', label: t.gymImage.body },
            { value: 'textColor', label: k.color.text },
          ]}
          value={part}
          onChange={setPart}
        />
        <ColorChoice key={part} value={look[part]} onChange={(hex) => onChange({ ...look, [part]: hex })} />
      </Card>
    </View>
  );
}
