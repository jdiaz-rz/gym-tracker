// Los degradados para los músculos de la imagen, que se ganan al subir de nivel. Con candado los que faltan.
import { useId } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { BODY_TINTS, type BodyTint, REWARDS } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { touch, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

const OPTIONS = REWARDS.flatMap((r) => (r.kind === 'cuerpo' ? [r] : []));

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
  value,
  onChange,
}: {
  level: number;
  value: BodyTint | null;
  onChange: (tint: BodyTint) => void;
}) {
  const c = useTheme();
  const k = useT().level;
  return (
    <View style={{ flexDirection: 'row' }}>
      {OPTIONS.map(({ tint, level: from }) => {
        const locked = from > level;
        const on = tint === value;
        return (
          <Pressable
            key={tint}
            accessibilityRole="button"
            accessibilityLabel={locked ? k.locked(k.tints[tint], from) : k.tints[tint]}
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
                <TintDot tint={tint} size={touch - 12} />
              </View>
              {locked ? (
                <View style={{ position: 'absolute' }}>
                  <Icon name="lock" size={18} mono color={c.text} />
                </View>
              ) : null}
            </View>
            <Txt variant="small" muted={locked} style={{ fontSize: 13 }}>
              {locked ? k.name(from) : k.tints[tint]}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
