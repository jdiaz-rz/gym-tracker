// Lo que se puede cambiar de la imagen de un entreno o de un mes: fondo, tamaño, colores y datos.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { GYM_BACKS, type GymBack, type GymLook, type GymStat, withBack } from '@/domain/gym-image';
import type { GymImageData } from '@/domain/gym-image-pick';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { ColorChoice } from '@/ui/color-choice';
import { Line, PANEL, PanelTitle } from '@/ui/image-look';
import { Card, Chip, Segments, Txt } from '@/ui/primitives';
import { Squares } from '@/ui/squares';

const FILL = { negro: '#0A0A0A', rojo: '#761414', claro: '#F0F0F0', transparente: 'transparent' } as const;

/** Los fondos, cada uno con su muestra. */
function Backs({ value, onChange }: { value: GymBack; onChange: (back: GymBack) => void }) {
  const c = useTheme();
  const names = useT().gymImage.backs;
  return (
    <View style={{ flexDirection: 'row', gap: space.xs }}>
      {GYM_BACKS.map((back) => (
        <Pressable
          key={back}
          accessibilityRole="button"
          accessibilityLabel={names[back]}
          accessibilityState={{ selected: back === value }}
          onPress={() => onChange(back)}
          style={{ flex: 1, gap: 6 }}>
          <View
            style={{
              height: 56,
              padding: 3,
              borderWidth: 2,
              borderRadius: 16,
              borderColor: back === value ? c.text : 'transparent',
            }}>
            <View
              style={{
                flex: 1,
                borderRadius: 11,
                overflow: 'hidden',
                backgroundColor: FILL[back],
                borderWidth: 1,
                borderColor: c.border,
              }}>
              {back === 'transparente' ? <Squares width={90} height={50} /> : null}
            </View>
          </View>
          <Txt variant="small" numberOfLines={1} style={{ textAlign: 'center', fontWeight: '600', fontSize: 13 }}>
            {names[back]}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}

export function GymLookEditor({
  look,
  onChange,
  stats,
  kind,
  exercises,
}: {
  look: GymLook;
  onChange: (look: GymLook) => void;
  /** Los datos que hay para mostrar. */
  stats: GymStat[];
  kind: GymImageData['kind'];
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
        <Backs value={look.back} onChange={(back) => onChange(withBack(look, back))} />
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
          <Chip
            label={t.gymImage.chips.body}
            selected={look.body}
            onPress={() => onChange({ ...look, body: !look.body })}
          />
          {shown.map((id) => (
            <Chip
              key={id}
              label={kind !== 'dia' && id === 'records' ? t.month.risen : t.gymImage.chips[id]}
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
