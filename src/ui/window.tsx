// Ventana que se abre encima de la pantalla: el panel que flota con el fondo oscurecido.
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { contentWidth, space, useTheme } from '@/theme';
import { AppModal } from '@/ui/app-modal';
import type { IconName } from '@/ui/icon';
import { FloatPanel } from '@/ui/pieces';

export function Window({
  title,
  visible = true,
  onClose,
  children,
  ...head
}: {
  title: string;
  icon?: IconName;
  /** En gris, a la derecha del título. */
  aside?: string;
  /** En gris, debajo del título. */
  note?: string;
  visible?: boolean;
  /** Con «atrás» del celular. */
  onClose: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  return (
    <AppModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ScrollView
        style={{ flex: 1, backgroundColor: c.veil }}
        // Arriba, para que el teclado no la tape.
        contentContainerStyle={{ paddingHorizontal: space.md, paddingTop: 96, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <View style={contentWidth} accessibilityViewIsModal>
          <FloatPanel inset big title={title} {...head}>
            {children}
          </FloatPanel>
        </View>
      </ScrollView>
    </AppModal>
  );
}
