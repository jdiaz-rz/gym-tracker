// La ventana encima de la pantalla que usa toda la app: tapa lo de atrás, así que trae su propio aviso de que algo falló.
import type { ComponentProps } from 'react';
import { Modal, View } from 'react-native';

import { FailNotice } from '@/ui/fail-notice';
import { noteTouch } from '@/ui/fail-watch';

export function AppModal({ children, ...rest }: ComponentProps<typeof Modal>) {
  return (
    <Modal {...rest}>
      <View style={{ flex: 1 }} onTouchStart={noteTouch}>
        {children}
        <FailNotice />
      </View>
    </Modal>
  );
}
