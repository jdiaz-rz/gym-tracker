// Ventana para cambiar un nombre. Si se cierra con "atrás" y hay algo escrito, pregunta antes de perderlo.
import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';

import type { RenameResult } from '@/db/rename';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Field } from '@/ui/fields';
import { Button, Card, Txt } from '@/ui/primitives';

export function RenameDialog({
  title,
  current,
  original,
  warning,
  onSave,
  onClose,
}: {
  title: string;
  current: string;
  /** El nombre que trae la app, o null si es algo propio. */
  original: string | null;
  /** Lo que cambia si se guarda ese nombre, o null. */
  warning?: (name: string) => string | null;
  onSave: (name: string) => Promise<RenameResult>;
  onClose: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.catalog.rename;
  const [name, setName] = useState(current);
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const next = name.trim();
  const changed = next !== '' && next !== current;
  const note = problem ?? (changed ? (warning?.(next) ?? null) : null);

  const save = async () => {
    setBusy(true);
    try {
      if ((await onSave(next)) === 'listo') return onClose();
      setProblem(k.taken);
    } catch (e) {
      setProblem(t.common.couldNot(e instanceof Error ? e.message : String(e)));
    }
    setAsking(false);
    setBusy(false);
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => (asking ? setAsking(false) : changed ? setAsking(true) : onClose())}>
      <ScrollView
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' }}
        // Arriba, para que el teclado no la tape.
        contentContainerStyle={{ padding: space.lg, paddingTop: space.xxl * 2 }}
        keyboardShouldPersistTaps="handled">
        <View style={contentWidth} accessibilityViewIsModal>
          <Card inset style={{ padding: space.lg, gap: space.md }}>
            <Txt variant="heading">{asking ? t.common.leave.title : title}</Txt>
            {asking ? null : (
              <Field
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setProblem(null);
                }}
                accessibilityLabel={title}
                autoFocus
              />
            )}
            {note ? (
              <Txt variant="small" style={{ color: c.warning }} accessibilityLiveRegion="polite">
                {note}
              </Txt>
            ) : null}
            <Button title={t.common.save} disabled={!changed || busy} onPress={save} />
            {original && original !== next && !asking ? (
              <Button kind="secondary" title={k.useOriginal(original)} onPress={() => setName(original)} />
            ) : null}
            <Button
              kind="secondary"
              title={asking ? t.common.leave.discard : t.common.cancel}
              disabled={busy}
              onPress={onClose}
            />
            {asking ? <Button kind="secondary" title={t.common.leave.stay} onPress={() => setAsking(false)} /> : null}
          </Card>
        </View>
      </ScrollView>
    </Modal>
  );
}
