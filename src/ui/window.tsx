// Ventana que se abre encima de la pantalla: el panel que flota con el fondo oscurecido.
import type { ReactNode } from 'react';
import { Modal, ScrollView, View } from 'react-native';

import { contentWidth, space, useTheme } from '@/theme';
import { FloatPanel } from '@/ui/pieces';

export function Window({
  title,
  visible = true,
  onClose,
  children,
}: {
  title: string;
  visible?: boolean;
  /** Con «atrás» del celular. */
  onClose: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ScrollView
        style={{ flex: 1, backgroundColor: c.veil }}
        // Arriba, para que el teclado no la tape.
        contentContainerStyle={{ paddingHorizontal: space.md, paddingTop: 96, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled">
        <View style={contentWidth} accessibilityViewIsModal>
          <FloatPanel inset big title={title}>
            {children}
          </FloatPanel>
        </View>
      </ScrollView>
    </Modal>
  );
}
