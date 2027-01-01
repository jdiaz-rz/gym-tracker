// Lo que se abre desde abajo, encima de la pantalla: un panel que flota, con el fondo oscurecido.
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { ZoneContext, contentWidth, space, useTheme } from '@/theme';
import { AppModal } from '@/ui/app-modal';
import { IconButton, Txt } from '@/ui/primitives';

export function BottomSheet({
  title,
  mark,
  note,
  plain,
  onClose,
  children,
}: {
  /** Con la ✕ al lado. Sin título, lo que va adentro trae su propio encabezado. */
  title?: string;
  /** Un dibujo antes del título. */
  mark?: ReactNode;
  /** Sin la ✕: adentro ya hay un «Cancelar». */
  plain?: boolean;
  /** En gris, debajo del título. */
  note?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <AppModal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          padding: space.md,
          paddingTop: insets.top + space.xl,
          paddingBottom: insets.bottom + space.md,
        }}>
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
            <ScrollView
              style={{ flexGrow: 0 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={title ? { padding: space.lg } : { padding: 14, paddingBottom: space.sm }}>
              {title ? (
                <View style={{ marginBottom: space.md }}>
                  <View style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    {mark}
                    <Txt accessibilityRole="header" variant="heading" style={{ flex: 1, fontSize: 24, lineHeight: 29 }}>
                      {title}
                    </Txt>
                    {plain ? null : (
                      <View style={{ marginRight: -space.sm, marginVertical: -space.xs }}>
                        <IconButton icon="close" label={t.common.close} onPress={onClose} />
                      </View>
                    )}
                  </View>
                  {note ? (
                    <Txt variant="small" muted>
                      {note}
                    </Txt>
                  ) : null}
                </View>
              ) : null}
              {children}
            </ScrollView>
          </ZoneContext>
        </View>
      </View>
    </AppModal>
  );
}
