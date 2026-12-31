// Sección "Turnar rutinas" de Mis rutinas: armar el turno (orden y semanas de cada rutina), verlo y apagarlo.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { saveRotation, stopRotation } from '@/db/rotation';
import type { RoutineSummary } from '@/db/routines';
import {
  MAX_WEEKS,
  type Rotation,
  type RotationItem,
  nextChange,
  repeatsNextWeek,
  routineForWeek,
} from '@/domain/rotation';
import { weekStartOf } from '@/domain/week';
import { space, useTheme } from '@/theme';
import { NumberBox, TextButton } from '@/ui/pieces';
import { Button, Card, SectionLabel, Txt, SmallButton } from '@/ui/primitives';
import { Stepper } from '@/ui/stepper';
import { useBusy } from '@/ui/use-busy';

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
  const c = useTheme();
  const t = useT();
  const k = t.routines.rotation;
  const db = useSQLiteContext();
  const [draft, setDraft] = useState<RotationItem[] | null>(null);
  const [busy, setBusy] = useBusy();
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

  const left = draft ? routines.filter((r) => !draft.some((it) => it.routineId === r.id)) : [];

  return (
    <View>
      <SectionLabel>{k.title}</SectionLabel>
      {draft ? (
        <Card style={{ padding: space.lg }}>
          <Txt variant="small" muted>
            {k.activeFirst}
          </Txt>
          {draft.map((it, i) => (
            <View
              key={it.routineId}
              style={{
                paddingVertical: space.lg,
                borderBottomWidth: 1,
                borderBottomColor: c.border,
                flexDirection: 'row',
                gap: 14,
              }}>
              <NumberBox n={i + 1} on={i === 0} />
              <View style={{ flex: 1 }}>
                <Txt variant="subheading" style={{ marginTop: 3, marginBottom: 10 }}>
                  {name(it.routineId)}
                </Txt>
                <Stepper
                  layout="big"
                  label={k.weeks}
                  value={String(it.weeks)}
                  onMinus={() => setWeeks(it.routineId, -1)}
                  onPlus={() => setWeeks(it.routineId, 1)}
                />
                {i > 0 ? (
                  <View style={{ flexDirection: 'row', marginTop: space.md }}>
                    <SmallButton
                      icon="trash"
                      title={k.remove}
                      onPress={() => setDraft((d) => d!.filter((x) => x.routineId !== it.routineId))}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          ))}
          {left.length ? (
            <View style={{ gap: space.sm, marginTop: space.lg }}>
              <Txt variant="small" muted>
                {k.add}
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {left.map((r) => (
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
          <View style={{ marginTop: space.lg, marginBottom: -space.sm, gap: space.xs }}>
            <Button
              title={k.save}
              disabled={busy || draft.length < 2}
              onPress={() => run(() => saveRotation(db, draft, today), k.saved)}
            />
            <TextButton title={t.common.cancel} onPress={() => setDraft(null)} />
          </View>
        </Card>
      ) : rotation ? (
        <Card style={{ padding: space.lg }}>
          <Turns rotation={rotation} today={today} name={name} />
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: 14 }}>
            <SmallButton grow icon="rotate" title={k.edit} onPress={openEditor} />
            <SmallButton grow title={k.stop} disabled={busy} onPress={() => run(() => stopRotation(db), k.stopped)} />
          </View>
        </Card>
      ) : (
        <View style={{ gap: 14, marginTop: -6 }}>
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

/** El turno andando: lo que queda de la rutina de ahora, cuándo cambia y el orden. */
function Turns({ rotation, today, name }: { rotation: Rotation; today: string; name: (id: string) => string }) {
  const c = useTheme();
  const k = useT().routines.rotation;
  const week = weekStartOf(today);
  const now = routineForWeek(rotation, week);
  const next = nextChange(rotation, week);
  const weeks = (id: string | undefined) => rotation.items.find((it) => it.routineId === id)?.weeks ?? 1;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <View style={{ flex: weeks(now ?? undefined), minWidth: 90, gap: 10 }}>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: c.accentBright }} />
          <Txt variant="small" style={{ fontWeight: '600' }}>
            {k.now}
          </Txt>
        </View>
        {next ? (
          <View style={{ flex: weeks(next.routineId), minWidth: 130, gap: 10 }}>
            <View
              style={{
                height: 10,
                borderRadius: 5,
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: c.tone('#6B6B6B'),
              }}
            />
            <Txt variant="small" muted>
              {k.from(Number(next.from.slice(8)))}
            </Txt>
          </View>
        ) : null}
      </View>
      <View style={{ marginTop: space.md, borderTopWidth: 1, borderTopColor: c.border }}>
        {rotation.items.map((it, i) => (
          <View
            key={it.routineId}
            style={{
              minHeight: 62,
              paddingVertical: space.sm,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
            }}>
            <NumberBox n={i + 1} on={it.routineId === now} />
            <Txt style={{ flex: 1, fontWeight: '600' }}>{name(it.routineId)}</Txt>
            <Txt variant="small" muted>
              {k.weeksCount(it.weeks)}
            </Txt>
          </View>
        ))}
      </View>
      {now && repeatsNextWeek(rotation, week) ? (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {k.repeating(name(now))}
        </Txt>
      ) : null}
    </>
  );
}
