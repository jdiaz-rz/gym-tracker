// Sección "Turnar rutinas" de Mis rutinas: armar el turno (orden y semanas de cada rutina), verlo y apagarlo.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { saveRotation, stopRotation } from '@/db/rotation';
import type { RoutineSummary } from '@/db/routines';
import { MAX_WEEKS, type Rotation, type RotationItem } from '@/domain/rotation';
import { space } from '@/theme';
import { Button, Card, SectionLabel, Txt, SmallButton } from '@/ui/primitives';
import { RotationStatus } from '@/ui/rotation-status';
import { Stepper } from '@/ui/stepper';

export function RotationSection({
  routines,
  rotation,
  today,
  onChanged,
}: {
  routines: RoutineSummary[];
  rotation: Rotation | null;
  today: string;
  onChanged: (notice: string) => void;
}) {
  const t = useT();
  const k = t.routines.rotation;
  const db = useSQLiteContext();
  const [draft, setDraft] = useState<RotationItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const name = (id: string) => routines.find((r) => r.id === id)?.name ?? '';
  const active = routines.find((r) => r.active);

  const run = async (fn: () => Promise<void>, notice: string) => {
    setBusy(true);
    try {
      await fn();
      setDraft(null);
      onChanged(notice);
    } finally {
      setBusy(false);
    }
  };

  // Al editar, la activa va primero y el resto sigue el orden del turno.
  const openEditor = () => {
    if (!active) return;
    const items = rotation?.items ?? [{ routineId: active.id, weeks: 1 }];
    const i = Math.max(
      0,
      items.findIndex((it) => it.routineId === active.id),
    );
    setDraft(
      items.some((it) => it.routineId === active.id)
        ? [...items.slice(i), ...items.slice(0, i)]
        : [{ routineId: active.id, weeks: 1 }, ...items],
    );
  };
  const setWeeks = (id: string, delta: number) =>
    setDraft((d) =>
      d!.map((it) => (it.routineId === id ? { ...it, weeks: Math.min(MAX_WEEKS, Math.max(1, it.weeks + delta)) } : it)),
    );

  return (
    <View>
      <SectionLabel>{k.title}</SectionLabel>
      {draft ? (
        <Card style={{ padding: space.lg, gap: space.lg }}>
          <Txt variant="small" muted>
            {k.activeFirst}
          </Txt>
          {draft.map((it, i) => (
            <View key={it.routineId} style={{ gap: space.sm }}>
              <Txt variant="subheading">{`${i + 1}. ${name(it.routineId)}`}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md, flexWrap: 'wrap' }}>
                <Stepper
                  label={k.weeks}
                  value={String(it.weeks)}
                  onMinus={() => setWeeks(it.routineId, -1)}
                  onPlus={() => setWeeks(it.routineId, 1)}
                />
                {i > 0 ? (
                  <SmallButton
                    title={k.remove}
                    onPress={() => setDraft((d) => d!.filter((x) => x.routineId !== it.routineId))}
                  />
                ) : null}
              </View>
            </View>
          ))}
          {routines.some((r) => !draft.some((it) => it.routineId === r.id)) ? (
            <View style={{ gap: space.sm }}>
              <Txt variant="small" muted>
                {k.add}
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {routines
                  .filter((r) => !draft.some((it) => it.routineId === r.id))
                  .map((r) => (
                    <SmallButton
                      key={r.id}
                      icon="add"
                      title={r.name}
                      onPress={() => setDraft((d) => [...d!, { routineId: r.id, weeks: 1 }])}
                    />
                  ))}
              </View>
            </View>
          ) : null}
          <Button
            title={k.save}
            disabled={busy || draft.length < 2}
            onPress={() => run(() => saveRotation(db, draft, today), k.saved)}
          />
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => setDraft(null)} />
          </View>
        </Card>
      ) : rotation ? (
        <Card style={{ padding: space.lg, gap: space.md }}>
          {rotation.items.map((it, i) => (
            <Txt key={it.routineId}>{`${i + 1}. ${name(it.routineId)} (${k.weeksCount(it.weeks)})`}</Txt>
          ))}
          <RotationStatus rotation={rotation} names={name} today={today} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <SmallButton title={k.edit} onPress={openEditor} />
            <SmallButton title={k.stop} disabled={busy} onPress={() => run(() => stopRotation(db), k.stopped)} />
          </View>
        </Card>
      ) : (
        <View style={{ gap: 14 }}>
          <Txt muted>{routines.length < 2 ? k.needTwo : k.intro}</Txt>
          <Button
            title={k.start}
            icon="rotate"
            kind="secondary"
            disabled={routines.length < 2 || !active}
            onPress={openEditor}
          />
        </View>
      )}
    </View>
  );
}
