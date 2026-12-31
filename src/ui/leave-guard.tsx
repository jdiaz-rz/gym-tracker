// Salir de una pantalla con cambios sin guardar: la detiene y pregunta (guardar, salir sin guardar o seguir editando).
import { usePreventRemove } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { AppModal } from '@/ui/app-modal';
import { Warning } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { useAsking } from '@/ui/privacy-gate';
import { Window } from '@/ui/window';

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
  // El permiso de salud se pregunta encima: mientras tanto esta ventana se quita.
  const asking = useAsking();
  const shown = visible && asking === null;
  if (children) {
    return (
      <AppModal visible={shown} transparent animationType="fade" onRequestClose={onStay}>
        <ScrollView
          style={{ flex: 1, backgroundColor: c.veil }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.md }}>
          <View style={contentWidth} accessibilityViewIsModal>
            {children}
          </View>
        </ScrollView>
      </AppModal>
    );
  }
  return (
    <Window title={k.title} visible={shown} onClose={onStay}>
      {problem ? (
        <Warning style={{ marginTop: 10, marginBottom: 18 }}>{problem}</Warning>
      ) : (
        <Txt variant="small" style={{ marginTop: 10, marginBottom: 18, color: c.textMuted }}>
          {k.text}
        </Txt>
      )}
      <View style={{ gap: space.sm }}>
        <Button title={k.stay} kind="light" disabled={busy} onPress={onStay} />
        {onSave ? <Button title={t.common.save} disabled={busy || problem !== null} onPress={onSave} /> : null}
        <Button title={k.discard} kind="secondary" disabled={busy} onPress={onDiscard} />
      </View>
    </Window>
  );
}
