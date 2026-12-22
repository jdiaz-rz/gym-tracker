// En la hoja de un ejercicio: elegir su descanso de hoy (−/+ o escribiéndolo), encender el automático y el botón de descansar.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { REST_STEP_SEC, clampRest, formatClock, parseRestText } from '@/domain/rest';
import { type ScheduledExercise, formatRest, formatRestOf } from '@/domain/routine';
import { radius, space, touch, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { Card, Chip, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

import { useRestTimer } from './rest-timer';

export function RestControl({
  ex,
  routineEx,
  onChanged,
}: {
  ex: ScheduledExercise;
  /** El ejercicio como está en la rutina; no hay si se agregó solo hoy. */
  routineEx: ScheduledExercise | undefined;
  /** Tras guardar un descanso nuevo (solo hoy). */
  onChanged?: (sec: number) => void;
}) {
  const c = useTheme();
  const t = useT();
  const r = t.session.rest;
  const rest = useRestTimer();
  const sec = rest.restOf(ex);
  const set = async (value: number) => {
    const v = clampRest(value);
    if (v === sec) return;
    await rest.setRest(ex.id, v);
    onChanged?.(v);
  };
  // Mientras se escribe, el texto vive aquí; al salir del campo se guarda si se entiende y si no, se descarta.
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const typed = draft === null ? null : parseRestText(draft);
    if (typed !== null) set(typed);
    setDraft(null);
  };

  const step = (label: string, a11y: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => set(sec + delta)}
      style={({ pressed }) => [
        styles.step,
        { borderColor: c.border, backgroundColor: pressed ? c.border : c.surfaceRaised },
      ]}>
      <Txt style={{ fontWeight: '700' }}>{label}</Txt>
    </Pressable>
  );

  return (
    <Card style={{ marginTop: space.lg, padding: space.md, gap: space.md }}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Txt variant="label" muted>
            {r.title}
          </Txt>
          <Txt variant="small" style={{ color: c.textFaint }}>
            {routineEx ? r.routine(formatRestOf(routineEx, t)) : r.normal(formatRest(ex.normalRestSec, t))}
          </Txt>
        </View>
        {step('−', r.minus30Rest, -REST_STEP_SEC)}
        <CenteredInput
          value={draft ?? formatClock(sec)}
          onFocus={() => setDraft(formatClock(sec))}
          onChangeText={setDraft}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType="decimal-pad"
          returnKeyType="done"
          selectTextOnFocus
          maxLength={5}
          accessibilityLabel={r.field(formatClock(sec))}
          style={[
            styles.clock,
            { color: c.text, borderColor: draft === null ? 'transparent' : c.border, backgroundColor: c.surfaceRaised },
          ]}
        />
        {step('+', r.plus30Rest, REST_STEP_SEC)}
      </View>
      {draft !== null ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {r.fieldHint}
        </Txt>
      ) : null}
      <View style={styles.row}>
        <Chip label={r.auto} selected={rest.autostart} onPress={() => rest.setAutostart(!rest.autostart)} />
        <Txt variant="small" style={{ flex: 1, color: c.textFaint }}>
          {rest.autostart ? r.autoOn : r.autoOff}
        </Txt>
      </View>
    </Card>
  );
}

/** Empieza el descanso de ese ejercicio. Va junto a las series y está siempre, con o sin el automático. */
export function RestButton({ ex, onStart }: { ex: ScheduledExercise; onStart: () => void }) {
  const t = useT();
  const rest = useRestTimer();
  return <SmallButton title={t.session.rest.start(formatClock(rest.restOf(ex)))} onPress={onStart} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  clock: {
    width: 84,
    minHeight: touch,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  step: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
