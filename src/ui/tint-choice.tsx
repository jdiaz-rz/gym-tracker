// El color de los músculos de la imagen: el de siempre o un degradado de los que se ganan. Con candado los que faltan.
import { useId } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { BODY_TINTS, type BodyTint, REWARDS } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { touch, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

const OPTIONS: { tint: BodyTint | null; level: number }[] = [
  { tint: null, level: 0 },
  ...REWARDS.flatMap((r) => (r.kind === 'cuerpo' ? [r] : [])),
];

/** La muestra de un degradado. */
export function TintDot({ tint, size }: { tint: BodyTint; size: number }) {
  // En la web los degradados de todos los dibujos comparten nombres.
  const id = `t${useId().replace(/\W/g, '')}`;
  const [from, to] = BODY_TINTS[tint];
  return (
    <Svg width={size} height={size} viewBox="0 0 10 10">
      <Defs>
        <LinearGradient id={id} x1={0} y1={0} x2={0} y2={10} gradientUnits="userSpaceOnUse">
          <Stop offset={0} stopColor={from} />
          <Stop offset={1} stopColor={to} />
        </LinearGradient>
      </Defs>
      <Circle cx={5} cy={5} r={5} fill={`url(#${id})`} />
    </Svg>
  );
}

export function TintChoice({
  level,
  base,
  baseName,
  value,
  onChange,
}: {
  level: number;
  /** El color de siempre y cómo se llama. */
  base: string;
  baseName: string;
  value: BodyTint | null;
  onChange: (tint: BodyTint | null) => void;
}) {
  const c = useTheme();
  const k = useT().level;
  return (
    <View style={{ flexDirection: 'row' }}>
      {OPTIONS.map(({ tint, level: from }) => {
        const locked = from > level;
        const on = tint === value;
        const name = tint ? k.tints[tint] : baseName;
        return (
          <Pressable
            key={tint ?? 'base'}
            accessibilityRole="button"
            accessibilityLabel={locked ? k.locked(name, from) : name}
            accessibilityState={{ selected: on, disabled: locked }}
            disabled={locked}
            onPress={() => onChange(tint)}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <View
              style={{
                width: touch,
                height: touch,
                borderRadius: touch / 2,
                borderWidth: 2,
                borderColor: on ? c.text : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ opacity: locked ? 0.35 : 1 }}>
                {tint ? (
                  <TintDot tint={tint} size={touch - 12} />
                ) : (
                  <View
                    style={{
                      width: touch - 12,
                      height: touch - 12,
                      borderRadius: touch / 2,
                      backgroundColor: base,
                      borderWidth: 1,
                      borderColor: c.border,
                    }}
                  />
                )}
              </View>
              {locked ? (
                <View style={{ position: 'absolute' }}>
                  <Icon name="lock" size={18} mono color={c.text} />
                </View>
              ) : null}
            </View>
            <Txt variant="small" muted={locked} style={{ fontSize: 13 }}>
              {locked ? k.name(from) : name}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
