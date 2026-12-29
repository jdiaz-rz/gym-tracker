// Menú corto que se abre abajo al sostener algo ya guardado: lo mismo que se puede hacer al tocarlo, pero de una vez.
import type { ReactNode } from 'react';
import { Platform, Pressable, Vibration, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';
import { BottomSheet } from '@/ui/bottom-sheet';
import { Icon, type IconName } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

/** Lo que va en el `Pressable` que lo abre: vibra corto al llegar. */
export function holding(open: (() => void) | undefined) {
  if (!open) return null;
  return {
    delayLongPress: 400,
    onLongPress: () => {
      if (Platform.OS !== 'web') Vibration.vibrate(20);
      open();
    },
  };
}

/** `danger`: borra algo, y va en rojo. */
export type HoldAction = { icon: IconName; title: string; danger?: boolean; disabled?: boolean; onPress: () => void };

export function HoldMenu({
  icon,
  title,
  note,
  actions,
  children,
  onClose,
}: {
  /** Qué es lo que se sostuvo. */
  icon: IconName;
  title: string;
  note?: string;
  actions: HoldAction[];
  /** En lugar de las acciones: una pregunta antes de seguir. */
  children?: ReactNode;
  onClose: () => void;
}) {
  const c = useTheme();
  return (
    <BottomSheet onClose={onClose}>
      <View
        style={{
          minHeight: 70,
          marginBottom: space.xs,
          paddingVertical: space.md,
          paddingHorizontal: space.lg,
          borderRadius: radius.md + 2,
          backgroundColor: c.accent,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
        }}>
        <Icon name={icon} size={34} color={c.onAccent} mono />
        <View style={{ flex: 1 }}>
          <Txt accessibilityRole="header" variant="subheading" style={{ color: c.onAccent }}>
            {title}
          </Txt>
          {note ? (
            <Txt variant="small" style={{ color: c.onAccentMuted }}>
              {note}
            </Txt>
          ) : null}
        </View>
      </View>
      {children ??
        actions.map((a, i) => {
          const ink = a.danger ? c.tone('#FF8080') : c.text;
          return (
            <Pressable
              key={a.title}
              accessibilityRole="button"
              disabled={a.disabled}
              onPress={a.onPress}
              style={({ pressed }) => ({
                minHeight: 62,
                paddingHorizontal: space.xs,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: c.tone('#333333'),
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                opacity: a.disabled ? 0.4 : pressed ? 0.6 : 1,
              })}>
              <Icon name={a.icon} size={26} color={ink} mono={a.danger} />
              <Txt variant="subheading" style={{ flex: 1, color: ink }}>
                {a.title}
              </Txt>
            </Pressable>
          );
        })}
    </BottomSheet>
  );
}
