// Lo que se gana con los niveles, con su muestra: el pecho en ese color o un trozo de la textura.
import { type ReactNode, useId, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { tonesOf } from '@/domain/gym-image';
import type { Tone } from '@/domain/image-scenes';
import { BODY_TINTS, type BodyTint, type Reward } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { FlatDrawing } from '@/ui/body-flat';
import { OFF } from '@/ui/body-tones';
import { useFigure, useFigureSex } from '@/ui/current-figure';
import { FIGURE_TONES } from '@/ui/gym-image';
import { Icon } from '@/ui/icon';
import { SceneSample } from '@/ui/image-scene';
import { LevelBadge } from '@/ui/level-badge';
import { rewardName } from '@/ui/level-names';
import { Card, CheckMark, Txt } from '@/ui/primitives';
import type { Tones } from '@/ui/rank-colors';

/** Lo que se enciende en la muestra. */
const LIT: ReadonlySet<Muscle> = new Set<Muscle>(['pecho', 'deltoide_anterior', 'deltoide_lateral', 'biceps']);
const RED = '#E03131';
/** El pecho y los hombros, en el cuadro del cuerpo. */
const CHEST = { x: 44, y: 62, size: 112 };

/** El pecho del cuerpo con los músculos en ese degradado (o en rojo) y el resto en ese tono (o apagado). */
export function Torso({ tint, tone, color }: { tint?: BodyTint | null; tone?: Tone | null; color?: string }) {
  // En la web los degradados de todos los dibujos comparten nombres.
  const id = `r${useId().replace(/\W/g, '')}`;
  const { front } = useFigure();
  const lit: Tones = tint
    ? { base: `url(#${id}base)`, light: `url(#${id}light)`, shade: `url(#${id}shade)` }
    : tonesOf(color ?? RED);
  const plain = tone ? FIGURE_TONES[tone] : OFF.dark;
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, LIT.has(m) ? lit : plain])) as Record<Muscle, Tones>;
  const [from, to] = BODY_TINTS[tint ?? 'azul'].map(tonesOf);
  const { x, y, size } = CHEST;
  return (
    <Svg width="100%" height="100%" viewBox={`${x} ${y} ${size} ${size}`} preserveAspectRatio="xMidYMid slice">
      <Defs>
        {(['base', 'light', 'shade'] as const).map((face) => (
          <LinearGradient key={face} id={`${id}${face}`} x1={0} y1={75} x2={0} y2={170} gradientUnits="userSpaceOnUse">
            <Stop offset={0} stopColor={from[face]} />
            <Stop offset={1} stopColor={to[face]} />
          </LinearGradient>
        ))}
      </Defs>
      <Rect x={x - size} y={y - size} width={size * 3} height={size * 3} fill="#1C1C1C" />
      <FlatDrawing drawing={front} colors={colors} plain={plain} selected={null} />
    </Svg>
  );
}

function Picture({ reward: r }: { reward: Reward }): ReactNode {
  if (r.kind === 'fondo') return <SceneSample texture={r.texture} tone={r.tone} />;
  if (r.kind === 'cuerpo') return <Torso tint={r.tint} />;
  if (r.kind === 'figura') return <Torso tone={r.tone} />;
  return null;
}

export function RewardSample({ reward: r, width, height }: { reward: Reward; width: number; height: number }) {
  if (r.kind === 'insignia') return <LevelBadge level={r.level} size={height} />;
  return (
    <View style={{ width, height, borderRadius: Math.min(radius.md, height / 4), overflow: 'hidden' }}>
      <Picture reward={r} />
    </View>
  );
}

const PER_ROW = 5;
const GAP = 7;

/** Un título con todo lo que se gana desde él hasta el que sigue. */
export function RewardGroup({
  at,
  title,
  range,
  rewards,
  level,
  onUse,
}: {
  /** El nivel con que empieza. */
  at: number;
  title: string;
  range: string;
  rewards: Reward[];
  /** El que se tiene ahora. */
  level: number;
  /** Sin él no se ofrece: todavía no hay ninguna imagen que hacer. */
  onUse?: (reward: Reward) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.level;
  const sex = useFigureSex();
  const [open, setOpen] = useState<number | null>(null);
  const won = at <= level;
  const shown = rewards.find((r) => r.level === open);
  return (
    <Card style={{ padding: space.lg }}>
      <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 58, alignItems: 'center' }}>
          <LevelBadge level={at} size={54} dim={!won} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="subheading">{title}</Txt>
          <Txt variant="small" muted>
            {range}
          </Txt>
        </View>
        {won ? <CheckMark on size={26} /> : <Icon name="lock" size={22} color={c.tone('#8F8F8F')} mono />}
      </View>
      {rewards.length ? (
        <View style={{ marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
          {rewards.map((r) => (
            <Sample
              key={r.level}
              reward={r}
              name={rewardName(r, t, sex)}
              won={r.level <= level}
              on={r.level === open}
              onPress={() => setOpen(r.level === open ? null : r.level)}
            />
          ))}
        </View>
      ) : null}
      {shown ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            minHeight: 68,
            marginTop: 14,
            padding: space.md,
            borderRadius: radius.md,
            backgroundColor: c.panel,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
          }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="subheading">{rewardName(shown, t, sex)}</Txt>
            <Txt variant="small" muted>
              {shown.level <= level ? k.yours : k.levelsLeft(shown.level - level)}
            </Txt>
          </View>
          {shown.level <= level && onUse ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onUse(shown)}
              style={({ pressed }) => ({
                minHeight: 44,
                paddingHorizontal: space.lg,
                borderRadius: radius.md - 1,
                backgroundColor: c.accent,
                justifyContent: 'center',
                opacity: pressed ? 0.75 : 1,
              })}>
              <Txt style={{ fontWeight: '600', color: c.onAccent }}>{k.use}</Txt>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function Sample({
  reward: r,
  name,
  won,
  on,
  onPress,
}: {
  reward: Reward;
  name: string;
  won: boolean;
  on: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  const k = useT().level;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={won ? `${name}. ${k.name(r.level)}` : k.locked(name, r.level)}
      accessibilityState={{ expanded: on }}
      onPress={onPress}
      style={{ width: `${(100 - 9) / PER_ROW}%`, alignItems: 'center', gap: 5 }}>
      <View
        style={{
          width: '100%',
          height: 58,
          borderRadius: radius.md,
          padding: on ? 2 : 0,
          borderWidth: on ? 2 : 0,
          borderColor: c.text,
        }}>
        <View style={{ flex: 1, borderRadius: on ? radius.sm : 13, overflow: 'hidden' }}>
          <Picture reward={r} />
          {won ? null : (
            <View
              style={{
                position: 'absolute',
                right: 4,
                bottom: 4,
                width: 22,
                height: 22,
                borderRadius: 7,
                backgroundColor: 'rgba(10,10,10,0.78)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="lock" size={14} color="#FFFFFF" mono />
            </View>
          )}
        </View>
      </View>
      <Txt variant="small" style={{ fontSize: 13, fontWeight: '600', color: won ? c.text : c.textMuted }}>
        {r.level}
      </Txt>
    </Pressable>
  );
}
