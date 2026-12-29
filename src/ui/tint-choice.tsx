// Elegir el color de los músculos: el rojo de siempre y los que se ganan, con su nivel si todavía no.
import { Pressable, View } from 'react-native';

import { BODY_TINTS, type BodyTint, REWARDS } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { touch, useTheme } from '@/theme';
import { LIT } from '@/ui/body-tones';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

const OPTIONS: { id: BodyTint | 'rojo'; hex: string; level: number }[] = [
  { id: 'rojo', hex: LIT.base, level: 0 },
  ...REWARDS.flatMap((r) => (r.kind === 'cuerpo' ? [{ id: r.tint, hex: BODY_TINTS[r.tint], level: r.level }] : [])),
];

export function TintChoice({
  level,
  value,
  onChange,
}: {
  level: number;
  value: BodyTint | null;
  onChange: (tint: BodyTint | null) => void;
}) {
  const c = useTheme();
  const k = useT().level;
  return (
    <View style={{ flexDirection: 'row' }}>
      {OPTIONS.map((o) => {
        const locked = o.level > level;
        const on = o.id === (value ?? 'rojo');
        const name = k.tints[o.id];
        return (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityLabel={locked ? k.locked(name, o.level) : name}
            accessibilityState={{ selected: on, disabled: locked }}
            disabled={locked}
            onPress={() => onChange(o.id === 'rojo' ? null : o.id)}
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
              <View
                style={{
                  width: touch - 12,
                  height: touch - 12,
                  borderRadius: touch / 2,
                  backgroundColor: o.hex,
                  opacity: locked ? 0.35 : 1,
                }}
              />
              {locked ? (
                <View style={{ position: 'absolute' }}>
                  <Icon name="lock" size={18} mono color={c.text} />
                </View>
              ) : null}
            </View>
            <Txt variant="small" muted={locked} style={{ fontSize: 13 }}>
              {locked ? k.name(o.level) : name}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
