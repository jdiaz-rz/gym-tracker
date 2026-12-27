// Revisión de una rutina escrita por una IA antes de crearla: días, ejercicios, avisos y lo que no se entendió.
import { router } from 'expo-router';
import { View } from 'react-native';

import { useT } from '@/i18n';
import type { Chosen } from '@/db/routine-text';
import { type TextRoutine, amountOf } from '@/domain/routine-text';
import { formatEffort, formatReps, formatRest } from '@/domain/routine';
import { space, useTheme } from '@/theme';
import { BodyPair, useMuscleOf } from '@/ui/body-mini';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, SmallButton, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';

export function AiReview({
  parsed,
  chosen,
  removed,
  busy,
  onPick,
  onRemove,
  onCreate,
  onBack,
}: {
  parsed: TextRoutine;
  chosen: Chosen;
  removed: number[];
  busy: boolean;
  /** Buscar en la lista cuál es el ejercicio de esa línea. */
  onPick: (line: { line: number; name: string }) => void;
  onRemove: (line: number) => void;
  onCreate: () => void;
  onBack: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.ai;
  const { normal } = useRestTimer();
  const muscleOf = useMuscleOf();

  const all = parsed.days.flatMap((d) => d.exercises);
  const pending = all.filter((e) => !chosen[e.line] && !removed.includes(e.line)).length;
  const kept = all.filter((e) => chosen[e.line] && !removed.includes(e.line)).length;

  return (
    <>
      <ScreenTitle>{parsed.name ?? t.routines.list.defaultName}</ScreenTitle>
      <Txt muted>{k.reviewNote}</Txt>
      {parsed.days.map((d) => (
        <View key={d.line} style={{ marginTop: space.lg, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View accessibilityRole="header" style={{ flex: 1 }}>
              <Txt variant="small" muted>
                {t.common.weekdays[d.weekday]}
              </Txt>
              <Txt variant="heading" style={{ fontSize: 24, lineHeight: 29 }}>
                {d.name}
              </Txt>
            </View>
            <BodyPair
              lit={
                new Set(
                  d.exercises.flatMap((e) =>
                    removed.includes(e.line) ? [] : (muscleOf?.get(chosen[e.line]?.id) ?? []),
                  ),
                )
              }
            />
          </View>
          {d.movedFrom !== 'none' ? (
            <Warning size={18}>{d.movedFrom === 'missing' ? k.movedMissing : k.movedTaken}</Warning>
          ) : null}
          <Card style={{ paddingVertical: space.xs, paddingHorizontal: space.lg }}>
            {d.exercises.map((e, i) => {
              const out = removed.includes(e.line);
              const missing = !chosen[e.line] && !out;
              const timed = chosen[e.line]?.timed;
              const { repsMin, repsMax, filled } = amountOf(e, timed);
              const detail = [
                `${e.sets} × ${formatReps(repsMin, repsMax, timed)}`,
                timed ? null : formatEffort(e.effort, t).toLowerCase(),
                formatRest(e.restSec ?? normal, t),
                e.note,
              ]
                .filter(Boolean)
                .join(', ');
              const notes = (
                <>
                  {e.withPrevious ? (
                    <Txt variant="small" muted>
                      {k.superset}
                    </Txt>
                  ) : null}
                  {filled.length ? (
                    <Warning size={18}>
                      {k.filled(filled.map((x) => (timed && x === 'reps' ? k.time : k.fields[x])).join(', '))}
                    </Warning>
                  ) : null}
                </>
              );
              if (missing) {
                return (
                  <View
                    key={e.line}
                    style={{
                      marginTop: 10,
                      marginBottom: space.sm,
                      marginHorizontal: -space.sm,
                      paddingTop: 14,
                      padding: space.md,
                      borderRadius: 16,
                      borderWidth: 1.5,
                      borderColor: c.warning,
                      gap: 3,
                    }}>
                    <Warning size={20}>{k.unknown}</Warning>
                    <Txt variant="subheading">{e.name}</Txt>
                    <Txt variant="small" muted>
                      {detail}
                    </Txt>
                    {notes}
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 9 }}>
                      <View style={{ flex: 1.6, flexDirection: 'row' }}>
                        <SmallButton grow title={k.pick} onPress={() => onPick({ line: e.line, name: e.name })} />
                      </View>
                      <SmallButton
                        grow
                        title={k.createIt}
                        onPress={() =>
                          router.push({ pathname: '/ejercicio/nuevo', params: { nombre: e.name, volver: '1' } })
                        }
                      />
                      <SmallButton grow title={k.skip} onPress={() => onRemove(e.line)} />
                    </View>
                  </View>
                );
              }
              return (
                <View
                  key={e.line}
                  style={{
                    paddingVertical: 13,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: c.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.md,
                  }}>
                  <View style={{ flex: 1, gap: 2, opacity: out ? 0.5 : 1 }}>
                    <Txt variant="subheading">{chosen[e.line]?.name ?? e.name}</Txt>
                    <Txt variant="small" muted>
                      {out ? k.skipped : detail}
                    </Txt>
                    {out ? null : notes}
                  </View>
                  {out ? <SmallButton title={t.today.screen.undo} onPress={() => onRemove(e.line)} /> : null}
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
          {parsed.skipped.slice(0, 8).map((x) => (
            <Txt key={x.line} variant="small" style={{ color: c.textFaint }}>
              {x.text}
            </Txt>
          ))}
        </View>
      ) : null}
      <View style={{ marginTop: space.sm, gap: space.md }}>
        {pending ? <Warning size={18}>{k.pendingUnknown(pending)}</Warning> : null}
        <Wide style={{ gap: space.sm }}>
          <Button title={k.create} disabled={busy || pending > 0 || kept === 0} onPress={onCreate} />
          <Button kind="secondary" icon="paste" title={k.back} onPress={onBack} />
        </Wide>
      </View>
    </>
  );
}
