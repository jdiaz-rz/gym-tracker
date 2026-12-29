// Lo que se puede cambiar de la imagen de un entreno o de un mes: fondo, tamaño, colores y datos.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { type GymLook, type GymStat, bodyColorOn, withBack } from '@/domain/gym-image';
import type { GymImageData } from '@/domain/gym-image-pick';
import { TEXTURES, TONES } from '@/domain/image-scenes';
import { openTone, sceneLevel } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { ColorChoice } from '@/ui/color-choice';
import { Icon } from '@/ui/icon';
import { SceneSample } from '@/ui/image-scene';
import { Line, PANEL, PanelTitle } from '@/ui/image-look';
import { Card, Chip, Segments, Txt } from '@/ui/primitives';
import { Squares } from '@/ui/squares';
import { FigureChoice, TintChoice } from '@/ui/tint-choice';

/** Una muestra que se toca, con candado y su nivel si falta ganarla. */
function Sample({
  name,
  from,
  level,
  on,
  onPress,
  children,
}: {
  name: string;
  /** El nivel desde el que se puede usar. */
  from: number;
  level: number;
  on: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const locked = from > level;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={locked ? t.gymImage.backLocked(name, from) : name}
      accessibilityState={{ selected: on, disabled: locked }}
      disabled={locked}
      onPress={onPress}
      style={{ width: `${100 / 3}%`, paddingHorizontal: 2, gap: 6 }}>
      <View
        style={{ height: 68, padding: 3, borderWidth: 2, borderRadius: 16, borderColor: on ? c.text : 'transparent' }}>
        <View
          style={{
            flex: 1,
            borderRadius: 11,
            overflow: 'hidden',
            opacity: locked ? 0.45 : 1,
            borderWidth: 1,
            borderColor: c.border,
          }}>
          {children}
        </View>
        {locked ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <View style={{ padding: 5, borderRadius: 16, backgroundColor: c.surface }}>
              <Icon name="lock" size={18} mono color={c.text} />
            </View>
          </View>
        ) : null}
      </View>
      <Txt variant="small" numberOfLines={1} style={{ textAlign: 'center', fontWeight: '600', fontSize: 13 }}>
        {locked ? t.level.name(from) : name}
      </Txt>
    </Pressable>
  );
}

const ROW = { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md } as const;

/** La textura del fondo y, debajo, su tono. */
function Backs({ look, level, onChange }: { look: GymLook; level: number; onChange: (look: GymLook) => void }) {
  const { backs, tones, toneTitle } = useT().gymImage;
  const { back: texture } = look;
  return (
    <>
      <View style={ROW}>
        {TEXTURES.map((x) => {
          const tone = openTone(x, look.tone, level);
          return (
            <Sample
              key={x}
              name={backs[x]}
              from={tone ? 0 : sceneLevel(x, 'negro')}
              level={level}
              on={x === texture}
              onPress={() => onChange(withBack(look, { back: x, tone: tone ?? look.tone }))}>
              <SceneSample texture={x} tone={tone ?? 'negro'} />
            </Sample>
          );
        })}
        <Sample
          name={backs.transparente}
          from={0}
          level={level}
          on={texture === 'transparente'}
          onPress={() => onChange(withBack(look, { back: 'transparente' }))}>
          <Squares width={120} height={62} />
        </Sample>
      </View>
      {texture === 'transparente' ? null : (
        <>
          <PanelTitle title={toneTitle} />
          <View style={ROW}>
            {TONES.map((tone) => (
              <Sample
                key={tone}
                name={tones[tone]}
                from={sceneLevel(texture, tone)}
                level={level}
                on={tone === look.tone}
                onPress={() => onChange(withBack(look, { tone }))}>
                <SceneSample texture={texture} tone={tone} />
              </Sample>
            ))}
          </View>
        </>
      )}
    </>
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
  return (
    <View style={{ marginTop: space.xl, gap: space.sm }}>
      <Card style={PANEL}>
        <PanelTitle icon="gallery" title={k.back.title} />
        <Backs level={level} look={look} onChange={onChange} />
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

      {look.body ? (
        <Card style={PANEL}>
          <PanelTitle title={t.gymImage.body} />
          <TintChoice
            level={level}
            base={bodyColorOn(look)}
            baseName={k.color.names.red}
            value={look.tint}
            onChange={(tint) => onChange({ ...look, tint })}
          />
          <Line />
          <PanelTitle title={t.gymImage.figure} />
          <FigureChoice
            level={level}
            auto={look.back === 'transparente' || look.tone === 'blanco' ? 'blanco' : 'negro'}
            value={look.figure}
            onChange={(figure) => onChange({ ...look, figure })}
          />
        </Card>
      ) : null}
      <Card style={PANEL}>
        <PanelTitle icon="drop" title={t.gymImage.textColor} />
        <ColorChoice value={look.textColor} onChange={(textColor) => onChange({ ...look, textColor })} />
      </Card>
    </View>
  );
}
