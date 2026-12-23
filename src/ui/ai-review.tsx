// Revisión de una rutina escrita por una IA antes de crearla: días, ejercicios, avisos y lo que no se entendió.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import type { Chosen } from '@/db/routine-text';
import type { TextRoutine } from '@/domain/routine-text';
import { formatEffort, formatReps, formatRest } from '@/domain/routine';
import { space, useTheme } from '@/theme';
import { ExercisePicker } from '@/ui/exercise-picker';
import { Button, Card, SectionLabel, Txt, SmallButton } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';

export function AiReview({
  parsed,
  chosen,
  removed,
  busy,
  onChoose,
  onRemove,
  onCreate,
  onBack,
}: {
  parsed: TextRoutine;
  chosen: Chosen;
  removed: number[];
  busy: boolean;
  onChoose: (line: number, ex: { id: string; name: string }) => void;
  onRemove: (line: number) => void;
  onCreate: () => void;
  onBack: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.ai;
  const { normal } = useRestTimer();
  const [picking, setPicking] = useState<{ line: number; name: string } | null>(null);

  if (picking) {
    return (
      <ExercisePicker
        title={k.pickTitle(picking.name)}
        onPick={(e) => {
          onChoose(picking.line, e);
          setPicking(null);
        }}
        onCancel={() => setPicking(null)}
      />
    );
  }

  const all = parsed.days.flatMap((d) => d.exercises);
  const pending = all.filter((e) => !chosen[e.line] && !removed.includes(e.line)).length;
  const kept = all.filter((e) => chosen[e.line] && !removed.includes(e.line)).length;

  return (
    <>
      <Txt variant="heading">{parsed.name ?? t.routines.list.defaultName}</Txt>
      <Txt variant="small" muted>
        {k.reviewNote}
      </Txt>
      {parsed.days.map((d) => (
        <View key={d.line} style={{ gap: space.sm }}>
          <SectionLabel>{`${t.common.weekdays[d.weekday]}, ${d.name}`}</SectionLabel>
          {d.movedFrom !== 'none' ? (
            <Txt variant="small" style={{ color: c.warning }}>
              {d.movedFrom === 'missing' ? k.movedMissing : k.movedTaken}
            </Txt>
          ) : null}
          <Card style={{ paddingHorizontal: space.lg }}>
            {d.exercises.map((e, i) => {
              const ex = chosen[e.line];
              const out = removed.includes(e.line);
              return (
                <View
                  key={e.line}
                  style={{
                    paddingVertical: 14,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: c.border,
                    gap: 4,
                    opacity: out ? 0.5 : 1,
                  }}>
                  <Txt variant="subheading" style={{ color: ex || out ? c.text : c.warning }}>
                    {ex ? ex.name : k.unknown(e.name)}
                  </Txt>
                  <Txt variant="small" muted>
                    {[
                      `${e.sets} × ${formatReps(e.repsMin, e.repsMax)}`,
                      formatEffort(e.effort, t),
                      formatRest(e.restSec ?? normal, t),
                      e.note,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </Txt>
                  {e.withPrevious ? (
                    <Txt variant="small" muted>
                      {k.superset}
                    </Txt>
                  ) : null}
                  {e.filled.length ? (
                    <Txt variant="small" style={{ color: c.warning }}>
                      {k.filled(e.filled.map((f) => k.fields[f]).join(', '))}
                    </Txt>
                  ) : null}
                  {out ? (
                    <Txt variant="small" muted>
                      {k.skipped}
                    </Txt>
                  ) : null}
                  {!ex || out ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: 4 }}>
                      {!out ? (
                        <>
                          <SmallButton title={k.pick} onPress={() => setPicking({ line: e.line, name: e.name })} />
                          <SmallButton
                            title={k.createIt}
                            onPress={() =>
                              router.push({ pathname: '/ejercicio/nuevo', params: { nombre: e.name, volver: '1' } })
                            }
                          />
                        </>
                      ) : null}
                      <SmallButton title={out ? t.today.screen.undo : k.skip} onPress={() => onRemove(e.line)} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </Card>
        </View>
      ))}
      {parsed.skipped.length ? (
        <View style={{ gap: 4 }}>
          <Txt variant="small" muted>
            {k.ignored(parsed.skipped.length)}
          </Txt>
          {parsed.skipped.slice(0, 8).map((s) => (
            <Txt key={s.line} variant="small" style={{ color: c.textFaint }}>
              {s.text}
            </Txt>
          ))}
        </View>
      ) : null}
      {pending ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {k.pendingUnknown(pending)}
        </Txt>
      ) : null}
      <Button title={k.create} disabled={busy || pending > 0 || kept === 0} onPress={onCreate} />
      <View style={{ flexDirection: 'row' }}>
        <SmallButton title={k.back} onPress={onBack} />
      </View>
    </>
  );
}
