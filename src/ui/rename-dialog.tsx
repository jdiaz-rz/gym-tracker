// Ventana para cambiar un nombre. Si se cierra con "atrás" y hay algo escrito, pregunta antes de perderlo.
import { useState } from 'react';
import { View } from 'react-native';

import type { RenameResult } from '@/db/rename';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Field } from '@/ui/fields';
import { TextButton, Warning } from '@/ui/pieces';
import { Button } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';
import { Window } from '@/ui/window';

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
  const t = useT();
  const k = t.catalog.rename;
  const [name, setName] = useState(current);
  const [problem, setProblem] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useBusy();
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
    <Window
      title={asking ? t.common.leave.title : title}
      onClose={() => (asking ? setAsking(false) : changed ? setAsking(true) : onClose())}>
      <View style={{ marginTop: 14, gap: space.sm }}>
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
        {note ? <Warning style={{ marginVertical: space.xs }}>{note}</Warning> : null}
        {asking ? <Button kind="light" title={t.common.leave.stay} onPress={() => setAsking(false)} /> : null}
        <Button title={t.common.save} disabled={!changed || busy} onPress={save} />
        {original && original !== next && !asking ? (
          <Button kind="secondary" title={k.useOriginal(original)} onPress={() => setName(original)} />
        ) : null}
        {asking ? (
          <Button kind="secondary" title={t.common.leave.discard} disabled={busy} onPress={onClose} />
        ) : (
          <TextButton title={t.common.cancel} onPress={onClose} />
        )}
      </View>
    </Window>
  );
}
