// Un ejercicio estancado: los botones para probar lo que se propone o dejarlo así, y el aviso de Hoy cuando son varios.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { type Plateaus, answerMany, answerPlateau, undoPlateau } from '@/db/plateau';
import type { Advice } from '@/domain/advice';
import { loadText, localDate } from '@/domain/logging';
import { climbSteps } from '@/domain/plateau';
import { type Routine, formatReps } from '@/domain/routine';
import { toKg } from '@/domain/units';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Notice, NoticeText, Pair } from '@/ui/notices';
import { Button, Txt } from '@/ui/primitives';
import { UndoLine } from '@/ui/undo-line';

/** Lo que se propone probar, dicho en la ficha. */
export function plateauPlan({ suggestion: s, unit, assisted, repsMin, repsMax }: Advice, t: Dict) {
  const k = t.plateau;
  if (s.kind !== 'estancado') return null;
  if (s.lowerKg !== null) {
    const w = `${loadText(s.lowerKg, unit, t)} ${unit}`;
    return { title: (assisted ? k.planHelp : k.planLower)(w), body: k.planText };
  }
  return s.reps
    ? { title: k.planReps(formatReps(s.reps.min, s.reps.max)), body: k.planRepsText(formatReps(repsMin, repsMax)) }
    : null;
}

/**
 * Van siempre debajo de la sugerencia: cuando no está estancado no muestran nada, y al responder dejan deshacer.
 * Cambiar las repeticiones pasa por Editar día, con las nuevas ya puestas y sin guardar.
 */
export function PlateauActions({
  advice,
  variantId,
  maxLoad,
  slot,
  onChanged,
}: {
  advice: Advice;
  variantId: string;
  /** El tope de la máquina, en su unidad. */
  maxLoad: number | null | undefined;
  /** El ejercicio en la rutina; sin él (agregado solo hoy) no hay repeticiones que cambiar. */
  slot: { dayId: string; exId: string } | null;
  onChanged: (what: 'bajar' | 'no' | 'deshacer') => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.plateau;
  const [done, setDone] = useState<{ what: 'bajar' | 'no'; on: string } | null>(null);
  const { suggestion: s, unit, assisted } = advice;
  if (s.kind !== 'estancado') {
    if (!done) return null;
    return (
      <UndoLine
        text={done.what === 'bajar' ? k.lowered : k.silenced}
        onUndo={async () => {
          await undoPlateau(db, variantId, done.on);
          setDone(null);
          onChanged('deshacer');
        }}
      />
    );
  }
  const answer = async (what: 'bajar' | 'no') => {
    const on = localDate(new Date());
    await answerPlateau(db, variantId, { kind: what, on, after: s.last });
    setDone({ what, on });
    onChanged(what);
  };
  const maxKg = maxLoad == null ? Infinity : toKg(maxLoad, unit);
  const lower = s.lowerKg === null ? null : `${loadText(s.lowerKg, unit, t)} ${unit}`;
  const reps = s.reps && formatReps(s.reps.min, s.reps.max);
  return (
    <View style={{ marginTop: 14, gap: 14 }}>
      {s.lowerKg === null ? null : (
        <Steps advice={advice} loads={climbSteps(s.weightKg, s.lowerKg, { ...advice, maxKg })} />
      )}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {lower !== null ? (
          <Answer>
            <Button tight title={(assisted ? k.help : k.lower)(lower)} onPress={() => answer('bajar')} />
          </Answer>
        ) : reps && slot ? (
          <Answer>
            <Button
              tight
              title={k.reps(reps)}
              onPress={() =>
                router.push({
                  pathname: '/editar-dia/[id]',
                  params: {
                    id: slot.dayId,
                    abierto: slot.exId,
                    min: String(s.reps!.min),
                    max: String(s.reps!.max),
                    estancado: variantId,
                    ultima: s.last,
                  },
                })
              }
            />
          </Answer>
        ) : null}
        <Answer>
          <Button tight kind="secondary" title={k.notNow} onPress={() => answer('no')} />
        </Answer>
      </View>
    </View>
  );
}

const Answer = ({ children }: { children: ReactNode }) => <View style={{ flex: 1 }}>{children}</View>;

/** Con cuánto sigue la próxima vez, y hasta dónde se vuelve a subir. */
function Steps({ advice, loads }: { advice: Advice; loads: number[] }) {
  const c = useTheme();
  const t = useT();
  const k = t.plateau;
  const { unit, repsMin, repsMax, plannedSets, assisted } = advice;
  const notes = [
    `${plannedSets} × ${formatReps(repsMin, repsMax)}`,
    k.whenDone(repsMax),
    assisted ? k.lessThanNow : k.beyond,
  ];
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {loads.map((kg, i) => {
        const soft = { fontSize: 13, color: i ? c.textMuted : c.onAccentMuted };
        return (
          <View
            key={k.steps[i]}
            style={{
              flex: 1,
              paddingVertical: space.md,
              paddingHorizontal: 10,
              borderRadius: 14,
              backgroundColor: i ? c.surfaceRaised : c.accent,
            }}>
            <Txt variant="small" style={soft}>
              {k.steps[i]}
            </Txt>
            <Txt variant="heading" numberOfLines={1} adjustsFontSizeToFit style={{ color: i ? c.text : c.onAccent }}>
              {`${loadText(kg, unit, t)} ${unit}`}
            </Txt>
            <Txt variant="small" style={soft}>
              {notes[i]}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

/** En Hoy: con varios estancados a la vez, una sola propuesta. */
export function PlateauMany({
  plateaus,
  routine,
  today,
  onChanged,
}: {
  plateaus: Plateaus | null;
  routine: Routine;
  today: string;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.plateau;
  if (!plateaus?.many) return null;
  const answer = async (what: 'descarga' | 'no') => {
    await answerMany(db, routine, today, what);
    onChanged();
  };
  return (
    <Notice
      id="estancado"
      icon="urgent"
      warn
      title={k.many(new Set(plateaus.stuck.map((s) => s.exerciseId)).size)}
      detail={k.manyWhy}>
      <NoticeText>{k.manyText}</NoticeText>
      <Pair>
        <Button title={k.manyStart} onPress={() => answer('descarga')} />
        <Button tight kind="secondary" title={k.notNow} onPress={() => answer('no')} />
      </Pair>
    </Notice>
  );
}
