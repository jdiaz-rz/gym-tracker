// Lo que se puede cambiar de la imagen de un entreno o de un mes: fondo, tamaño, colores y datos.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { GYM_BACKS, type GymBack, type GymLook, type GymStat, withBack } from '@/domain/gym-image';
import type { GymImageData } from '@/domain/gym-image-pick';
import { backLevel } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { ColorChoice } from '@/ui/color-choice';
import { BACKS } from '@/ui/gym-image';
import { Icon } from '@/ui/icon';
import { Line, PANEL, PanelTitle } from '@/ui/image-look';
import { Card, Chip, Segments, Txt } from '@/ui/primitives';
import { Squares } from '@/ui/squares';
import { TintChoice } from '@/ui/tint-choice';

/** Los fondos, cada uno con su muestra. */
function Backs({ value, level, onChange }: { value: GymBack; level: number; onChange: (back: GymBack) => void }) {
  const c = useTheme();
  const t = useT();
  const { backs: names, backLocked } = t.gymImage;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md }}>
      {GYM_BACKS.map((back) => {
        const from = backLevel(back) ?? 0;
        const locked = from > level;
        return (
          <Pressable
            key={back}
            accessibilityRole="button"
            accessibilityLabel={locked ? backLocked(names[back], from) : names[back]}
            accessibilityState={{ selected: back === value, disabled: locked }}
            disabled={locked}
            onPress={() => onChange(back)}
            style={{ width: '25%', paddingHorizontal: 2, gap: 6 }}>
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
                  backgroundColor: BACKS[back].fill ?? 'transparent',
                  opacity: locked ? 0.45 : 1,
                  borderWidth: 1,
                  borderColor: c.border,
                }}>
                {back === 'transparente' ? <Squares width={90} height={50} /> : null}
              </View>
              {locked ? (
                <View style={{ position: 'absolute', top: 17, left: 0, right: 0, alignItems: 'center' }}>
                  <Icon name="lock" size={20} mono color="#FFFFFF" />
                </View>
              ) : null}
            </View>
            <Txt variant="small" numberOfLines={1} style={{ textAlign: 'center', fontWeight: '600', fontSize: 13 }}>
              {locked ? t.level.name(from) : names[back]}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function GymLookEditor({
  look,
  onChange,
  stats,
  kind,
  level,
  exercises,
}: {
  look: GymLook;
  /** Para los fondos y los degradados que se ganan. */
  level: number;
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
        <Backs level={level} value={look.back} onChange={(back) => onChange(withBack(look, back))} />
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
        <ColorChoice
          key={part}
          value={look[part]}
          off={part === 'bodyColor' && look.tint !== null}
          onChange={(hex) =>
            onChange(part === 'bodyColor' ? { ...look, bodyColor: hex, tint: null } : { ...look, textColor: hex })
          }
        />
        {part === 'bodyColor' ? (
          <>
            <Line />
            <PanelTitle title={t.gymImage.tints} />
            <TintChoice level={level} value={look.tint} onChange={(tint) => onChange({ ...look, tint })} />
          </>
        ) : null}
      </Card>
    </View>
  );
}
