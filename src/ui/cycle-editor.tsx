// Editor de una rutina en modo ciclo: los días en orden, con sus descansos después, para subir, bajar,
// duplicar, quitar o agregar. Cada día se edita en su propia pantalla.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { addCycleDay, moveCycleDay, setRestAfter } from '@/db/cycle';
import { removeDay } from '@/db/routines';
import { saveAsDay } from '@/db/saved-days';
import { MAX_REST } from '@/domain/cycle';
import type { Routine, RoutineDay } from '@/domain/routine';
import { space } from '@/theme';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { EditDayRow } from '@/ui/edit-day-row';
import { TextButton, Wide } from '@/ui/pieces';
import { Button, Card, Txt, SmallButton } from '@/ui/primitives';
import { Tile } from '@/ui/rows';
import { Stepper } from '@/ui/stepper';

type Open = { kind: 'opciones' | 'quitar'; dayId: string } | { kind: 'agregar' } | null;

export function CycleEditor({
  routine,
  saved,
  onChanged,
}: {
  routine: Routine;
  saved: RoutineDay[];
  onChanged: () => void;
}) {
  const t = useT();
  const k = t.routines.edit;
  const y = t.routines.cycle;
  const db = useSQLiteContext();
  const muscleOf = useMuscleOf();
  const [open, setOpen] = useState<Open>(null);
  const [busy, setBusy] = useState(false);
  /** El día que se acaba de guardar aparte. */
  const [kept, setKept] = useState<string | null>(null);
  const openId = open && 'dayId' in open ? open.dayId : null;
  const openEditor = (dayId: string) => router.push({ pathname: '/editar-dia/[id]', params: { id: dayId } });

  /** `stay`: deja abiertas las opciones, para tocar varias veces seguidas. */
  const run = async (fn: () => Promise<unknown>, stay = false) => {
    setBusy(true);
    try {
      await fn();
      if (!stay) setOpen(null);
      onChanged();
    } finally {
      setBusy(false);
    }
  };
  const add = (copyOf: string | null) =>
    run(async () => {
      const id = await addCycleDay(db, routine.id, copyOf);
      if (!copyOf) openEditor(id);
    });

  return (
    <>
      {routine.days.length ? (
        <Card style={{ padding: 6 }}>
          {routine.days.map((day, i) => {
            const rest = day.restAfter ?? 0;
            const shown = open && openId === day.id ? open.kind : null;
            return (
              <EditDayRow
                key={day.id}
                label={y.dayN(i + 1)}
                day={day}
                note={rest ? y.restAfter(rest) : null}
                lit={musclesOf(day, muscleOf)}
                line={i > 0 && openId !== day.id && openId !== routine.days[i - 1].id}
                open={shown !== null}
                dim={openId !== null}
                done={kept === day.id ? k.savedAsDay : null}
                onEdit={() => openEditor(day.id)}
                onToggle={() => {
                  setKept(null);
                  setOpen(shown ? null : { kind: 'opciones', dayId: day.id });
                }}>
                {shown === 'quitar' ? (
                  <View style={{ gap: space.md }}>
                    <Txt>{k.confirmRemove(day.name)}</Txt>
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <SmallButton
                        title={k.yesRemove}
                        accent
                        disabled={busy}
                        onPress={() => run(() => removeDay(db, day.id))}
                      />
                      <SmallButton title={t.common.cancel} onPress={() => setOpen(null)} />
                    </View>
                  </View>
                ) : (
                  <>
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <Tile
                        compact
                        icon="copy"
                        title={k.duplicate}
                        disabled={busy}
                        onPress={() => run(() => addCycleDay(db, routine.id, day.id, day.id))}
                      />
                      <Tile
                        compact
                        icon="savedDay"
                        title={k.saveAsDay}
                        onPress={async () => {
                          await saveAsDay(db, day.id);
                          setKept(day.id);
                          setOpen(null);
                          onChanged();
                        }}
                      />
                      <Tile
                        compact
                        icon="trash"
                        title={k.remove}
                        onPress={() => setOpen({ kind: 'quitar', dayId: day.id })}
                      />
                    </View>
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <Tile
                        compact
                        icon="up"
                        title={y.up}
                        disabled={busy || i === 0}
                        onPress={() => run(() => moveCycleDay(db, routine.id, day.id, -1), true)}
                      />
                      <Tile
                        compact
                        icon="down"
                        title={y.down}
                        disabled={busy || i === routine.days.length - 1}
                        onPress={() => run(() => moveCycleDay(db, routine.id, day.id, 1), true)}
                      />
                    </View>
                    <Stepper
                      label={y.restLabel}
                      value={String(rest)}
                      onMinus={() => rest > 0 && run(() => setRestAfter(db, day.id, rest - 1), true)}
                      onPlus={() => rest < MAX_REST && run(() => setRestAfter(db, day.id, rest + 1), true)}
                    />
                  </>
                )}
              </EditDayRow>
            );
          })}
        </Card>
      ) : null}
      {open?.kind === 'agregar' ? (
        <Wide style={{ gap: space.sm }}>
          <Button title={k.empty} kind="secondary" disabled={busy} onPress={() => add(null)} />
          {saved.map((d) => (
            <Button key={d.id} title={k.copySaved(d.name)} kind="secondary" disabled={busy} onPress={() => add(d.id)} />
          ))}
          <TextButton title={t.common.cancel} onPress={() => setOpen(null)} />
        </Wide>
      ) : (
        <Wide>
          <Button
            title={y.addDay}
            icon="add"
            kind="secondary"
            disabled={busy}
            onPress={() => (saved.length ? setOpen({ kind: 'agregar' }) : add(null))}
          />
        </Wide>
      )}
    </>
  );
}
