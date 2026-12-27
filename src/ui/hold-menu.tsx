// Menú corto que se abre abajo al sostener algo ya guardado: lo mismo que se puede hacer al tocarlo, pero de una vez.
import type { ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { ZoneContext, contentWidth, radius, space, useTheme } from '@/theme';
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
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: space.md, paddingBottom: insets.bottom + space.md }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.common.cancel}
          onPress={onClose}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: c.veil }}
        />
        <View
          accessibilityViewIsModal
          style={[
            contentWidth,
            {
              flexShrink: 1,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: c.tone('#3D3D3D'),
              backgroundColor: c.floating,
              overflow: 'hidden',
            },
          ]}>
          <ZoneContext value="float">
            <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 14, paddingBottom: space.sm }}>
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
            </ScrollView>
          </ZoneContext>
        </View>
      </View>
    </Modal>
  );
}
