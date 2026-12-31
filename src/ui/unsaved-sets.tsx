// Aviso en Hoy, debajo de un ejercicio: series escritas que no se guardaron con ✓. Se guardan o descartan ahí mismo.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { View } from 'react-native';

import { deleteDraft, saveDraft } from '@/db/set-draft';
import { loadUnsaved, saveUnsaved } from '@/db/unsaved';
import { setText } from '@/domain/logging';
import type { RoutineDay } from '@/domain/routine';
import { type UnsavedSet, positionOf } from '@/domain/set-draft';
import { holdText } from '@/domain/timed';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { ZoneContext, space, useTheme } from '@/theme';
import { NAME_LEFT } from '@/ui/day-plan';
import { SmallButton, Txt } from '@/ui/primitives';
import { UndoLine } from '@/ui/undo-line';
import { useBusy } from '@/ui/use-busy';

type ByExercise = Record<string, UnsavedSet[]>;

/** Lo que quedó sin guardar en ese día, por ejercicio. Se vuelve a leer al volver a Hoy y cuando cambia `day`. */
export function useUnsavedSets(day: RoutineDay | null, today: string) {
  const db = useSQLiteContext();
  const [unsaved, setUnsaved] = useState<ByExercise>({});
  /** Lo descartado hace un momento, por si fue sin querer. Se olvida al salir de Hoy. */
  const [gone, setGone] = useState<ByExercise>({});
  const read = useCallback(async () => (day ? loadUnsaved(db, day, today) : {}), [db, day, today]);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      read().then((u) => alive && setUnsaved(u));
      return () => {
        alive = false;
      };
    }, [read]),
  );
  useFocusEffect(useCallback(() => () => setGone({}), []));

  const discard = async (slotId: string) => {
    const items = unsaved[slotId] ?? [];
    for (const i of items) await deleteDraft(db, today, i.draft);
    setGone((g) => ({ ...g, [slotId]: items }));
    setUnsaved(await read());
  };
  const restore = async (slotId: string) => {
    for (const i of gone[slotId] ?? []) await saveDraft(db, today, i.draft);
    setGone((g) => ({ ...g, [slotId]: [] }));
    setUnsaved(await read());
  };
  return { unsaved, gone, discard, restore };
}

export function UnsavedSets({
  state,
  day,
  slotId,
  today,
  deload,
  onOpen,
  onChanged,
}: {
  state: ReturnType<typeof useUnsavedSets>;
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
  const [busy, setBusy] = useBusy();
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const items = state.unsaved[slotId] ?? [];
  const complete = items.every((i) => i.values !== null);
  const missing = items.filter((i) => i.values === null);
  const what = !complete
    ? missing.every((i) => !i.draft.reps.trim())
      ? missing[0].timed
        ? k.noTime
        : k.noReps
      : missing.every((i) => !i.draft.load.trim())
        ? k.noLoad
        : k.incomplete
    : items.length > 1
      ? k.many(items.length)
      : k.one;

  return (
    <View style={{ paddingLeft: NAME_LEFT, paddingBottom: space.md }}>
      <Txt variant="small" style={{ marginBottom: space.xs, fontWeight: '600', color: c.warning }}>
        {what}
      </Txt>
      {items.map((i) => (
        <Row
          key={i.draft.key}
          name={positionOf(i.draft.key) === null ? k.changed(i.number) : t.session.row.name(i.number)}>
          {written(i, t)}
        </Row>
      ))}
      <ZoneContext value="panel">
        <View style={{ marginTop: 10, flexDirection: 'row', gap: space.sm }}>
          <SmallButton
            grow
            accent
            disabled={busy}
            title={!complete ? k.complete : items.length > 1 ? k.saveAll(items.length) : t.common.save}
            onPress={() =>
              complete
                ? run(async () => {
                    await saveUnsaved(db, day, slotId, today, deload);
                    onChanged();
                  })
                : onOpen()
            }
          />
          <SmallButton grow title={k.discard} disabled={busy} onPress={() => run(() => state.discard(slotId))} />
        </View>
      </ZoneContext>
    </View>
  );
}

/** «Descartaste la serie 3. Deshacer». */
export function DiscardedSets({ state, slotId }: { state: ReturnType<typeof useUnsavedSets>; slotId: string }) {
  const t = useT();
  const k = t.session.unsaved;
  const items = state.gone[slotId] ?? [];
  if (!items.length) return null;
  const [first] = items;
  const text =
    items.length > 1
      ? k.goneMany(items.length)
      : (positionOf(first.draft.key) === null ? k.goneChange : k.gone)(first.number);
  return <UndoLine style={{ marginLeft: NAME_LEFT }} text={text} onUndo={() => state.restore(slotId)} />;
}

/** Lo que se alcanzó a escribir: «20 kg × 8», «40 kg», «8 reps» o «0:45». */
function written({ draft: d, timed }: UnsavedSet, t: Dict): string {
  const load = d.load.trim() ? `${d.load.trim()} ${d.unit}` : '';
  const reps = timed ? holdText(d.reps.trim()) : d.reps.trim();
  return load && reps ? setText(d.load.trim(), d.unit, reps, t, timed) : load || (reps ? `× ${reps}` : '');
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: c.warning,
        }}
      />
      <Txt style={{ flex: 1, color: c.textSoft }}>{name}</Txt>
      <Txt style={{ fontWeight: '600' }}>{children}</Txt>
    </View>
  );
}
