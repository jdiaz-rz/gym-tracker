// Salir de una pantalla con cambios sin guardar: la detiene y pregunta (guardar, salir sin guardar o seguir editando).
import { usePreventRemove } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';

/**
 * `changed`: hay algo que se perdería. `closeInner`: lo que "atrás" debe cerrar antes que la pantalla (un buscador
 * abierto dentro), o null.
 */
export function useLeaveGuard(changed: boolean, closeInner: (() => void) | null = null) {
  const [off, setOff] = useState(false);
  const [pending, setPending] = useState<{ go: () => void } | null>(null);
  const disable = usePreventRemove((changed || closeInner !== null) && !off, ({ repeat }) => {
    if (closeInner) closeInner();
    else setPending({ go: repeat });
  });
  return {
    /** La persona quiso salir y falta que decida. */
    asking: pending !== null,
    stay: () => setPending(null),
    /** Sale sin más preguntas: a donde iba o, si no iba a ningún lado, con `fallback`. */
    leave: (fallback: () => void) => {
      setOff(true);
      setPending(null);
      if (pending) pending.go();
      else {
        disable();
        fallback();
      }
    },
  };
}

export function LeaveDialog({
  visible,
  problem = null,
  busy = false,
  onSave,
  onDiscard,
  onStay,
  children,
}: {
  visible: boolean;
  /** Por qué no se puede guardar todavía, o null. */
  problem?: string | null;
  busy?: boolean;
  /** Sin esto no se ofrece guardar (lo escrito todavía no es algo que se guarde). */
  onSave?: () => void;
  onDiscard: () => void;
  onStay: () => void;
  /** Reemplaza las opciones: otra pregunta que hace falta antes de guardar. */
  children?: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.common.leave;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onStay}>
      <ScrollView
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.lg }}>
        <View style={contentWidth} accessibilityViewIsModal>
          {children ?? (
            <Card inset style={{ padding: space.lg, gap: space.sm }}>
              <Txt variant="heading">{k.title}</Txt>
              <Txt variant="small" style={{ color: problem ? c.warning : c.textMuted }}>
                {problem ?? k.text}
              </Txt>
              {onSave ? <Button title={t.common.save} disabled={busy || problem !== null} onPress={onSave} /> : null}
              <Button title={k.discard} kind="secondary" disabled={busy} onPress={onDiscard} />
              <Button title={k.stay} kind="secondary" disabled={busy} onPress={onStay} />
            </Card>
          )}
        </View>
      </ScrollView>
    </Modal>
  );
}
