// Un ejercicio estancado: los botones para probar lo que se propone o dejarlo así, y el aviso de Hoy cuando son varios.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { type Plateaus, answerMany, answerPlateau, undoPlateau } from '@/db/plateau';
import type { Advice } from '@/domain/advice';
import { loadText, localDate } from '@/domain/logging';
import { type Routine, formatReps } from '@/domain/routine';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Icon } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { UndoLine } from '@/ui/undo-line';

/**
 * Van siempre debajo de la sugerencia: cuando no está estancado no muestran nada, y al responder dejan deshacer.
 * Cambiar las repeticiones pasa por Editar día, con las nuevas ya puestas y sin guardar.
 */
export function PlateauActions({
  advice,
  variantId,
  slot,
  onChanged,
}: {
  advice: Advice;
  variantId: string;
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
  const lower = s.lowerKg === null ? null : `${loadText(s.lowerKg, unit, t)} ${unit}`;
  const reps = s.reps && formatReps(s.reps.min, s.reps.max);
  return (
    <View style={{ marginTop: space.md, gap: space.xs }}>
      {lower !== null ? (
        <Button kind="secondary" title={(assisted ? k.help : k.lower)(lower)} onPress={() => answer('bajar')} />
      ) : reps && slot ? (
        <Button
          kind="secondary"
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
      ) : null}
      <TextButton title={k.notNow} onPress={() => answer('no')} />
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
    <Card style={{ marginTop: 18, padding: space.lg, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="deload" size={34} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt accessibilityRole="header" variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
            {k.many(new Set(plateaus.stuck.map((s) => s.exerciseId)).size)}
          </Txt>
          <Txt variant="small" muted>
            {k.manyText}
          </Txt>
        </View>
      </View>
      <View style={{ gap: space.xs }}>
        <Button title={k.manyStart} kind="secondary" onPress={() => answer('descarga')} />
        <TextButton title={k.notNow} onPress={() => answer('no')} />
      </View>
    </Card>
  );
}
