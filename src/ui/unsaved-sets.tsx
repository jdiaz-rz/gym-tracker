// Aviso en Hoy, debajo de un ejercicio: series escritas que no se guardaron con ✓. Se guardan o descartan ahí mismo.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { deleteDraft } from '@/db/set-draft';
import { loadUnsaved, saveUnsaved } from '@/db/unsaved';
import type { RoutineDay } from '@/domain/routine';
import { type UnsavedSet, positionOf } from '@/domain/set-draft';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

/** Lo que quedó sin guardar en ese día, por ejercicio. Se vuelve a leer al volver a Hoy y cuando cambia `day`. */
export function useUnsavedSets(day: RoutineDay | null, today: string): Record<string, UnsavedSet[]> {
  const db = useSQLiteContext();
  const [unsaved, setUnsaved] = useState<Record<string, UnsavedSet[]>>({});
  useFocusEffect(
    useCallback(() => {
      if (!day) return;
      let alive = true;
      loadUnsaved(db, day, today).then((u) => alive && setUnsaved(u));
      return () => {
        alive = false;
      };
    }, [db, day, today]),
  );
  return unsaved;
}

export function UnsavedSets({
  items,
  day,
  slotId,
  today,
  deload,
  onOpen,
  onChanged,
}: {
  items: UnsavedSet[];
  day: RoutineDay;
  slotId: string;
  today: string;
  deload: boolean;
  /** Abre la hoja, para completar lo que falta. */
  onOpen: () => void;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.session.unsaved;
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      onChanged();
    } finally {
      setBusy(false);
    }
  };
  const complete = items.every((i) => i.values !== null);
  const [first] = items;
  const what =
    items.length > 1
      ? k.many(items.length)
      : positionOf(first.draft.key) === null
        ? k.changed(first.number)
        : k.one(first.number);
  const detail = complete
    ? items.map(({ draft: d }) => `${d.load.trim()} ${d.unit} × ${d.reps.trim()}`).join(' · ')
    : k.incomplete;
  return (
    // Alineado con el nombre del ejercicio.
    <View
      style={{ paddingLeft: space.lg + 28 + space.md, paddingRight: space.lg, paddingBottom: space.md, gap: space.sm }}>
      <Txt variant="small" style={{ color: c.warning }}>
        {what}: {detail}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {complete ? (
          <SmallButton
            title={t.common.save}
            accent
            disabled={busy}
            onPress={() => run(() => saveUnsaved(db, day, slotId, today, deload))}
          />
        ) : (
          <SmallButton title={k.complete} accent disabled={busy} onPress={onOpen} />
        )}
        <SmallButton
          title={k.discard}
          disabled={busy}
          onPress={() =>
            run(async () => {
              for (const i of items) await deleteDraft(db, today, i.draft);
            })
          }
        />
      </View>
    </View>
  );
}
