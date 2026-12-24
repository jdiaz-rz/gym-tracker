// En la hoja de un ejercicio: el descanso. Elegirlo (−15/+15 o escribiéndolo), empezarlo y encender el automático.
// Cuando corre, lo reemplaza el panel grande de arriba (rest-running).
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { REST_STEP_SEC, clampRest, formatClock, parseRestText } from '@/domain/rest';
import { type ScheduledExercise, formatRest, formatRestOf } from '@/domain/routine';
import { useT } from '@/i18n';
import { font, radius, space, touch, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { Button, Card, Txt, withTypeface } from '@/ui/primitives';
import { SwitchRow } from '@/ui/rows';
import { RestStep } from '@/ui/rest-parts';
import { useRestTimer } from '@/ui/rest-timer';

export function RestControl({
  ex,
  routineEx,
  pair,
  briefSec,
  onStart,
  onChanged,
}: {
  /** De quién es el descanso: en una biserie, del último de los dos. */
  ex: ScheduledExercise;
  /** El ejercicio como está en la rutina; no hay si se agregó solo hoy. */
  routineEx: ScheduledExercise | undefined;
  /** Va en biserie: se descansa después de los dos. */
  pair: boolean;
  /** Ahora solo toca una pausa corta, de estos segundos. */
  briefSec: number | null;
  onStart: () => void;
  /** Tras guardar un descanso nuevo (solo hoy). */
  onChanged: (sec: number) => void;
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
    onChanged(v);
  };
  const usual = routineEx ? formatRestOf(routineEx, t) : formatRest(ex.normalRestSec, t);

  return (
    <Card style={{ marginTop: space.sm, padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Ring />
        <View style={{ flex: 1 }}>
          <Txt variant="small" muted>
            {r.title}
          </Txt>
          <ClockField sec={sec} onChange={set} />
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <RestStep sign={-1} label={r.lessRest} size={STEP} onPress={() => set(sec - REST_STEP_SEC)} />
          <RestStep sign={1} label={r.moreRest} size={STEP} onPress={() => set(sec + REST_STEP_SEC)} />
        </View>
      </View>
      <Button
        kind="light"
        icon="rest"
        title={briefSec === null ? r.go : r.goBrief(formatClock(briefSec))}
        onPress={onStart}
      />
      <Txt variant="small" muted>
        {pair ? r.afterPair(usual) : routineEx ? r.routine(usual) : r.normal(usual)}
      </Txt>
      <View style={{ marginBottom: -6, paddingTop: 6, borderTopWidth: 1, borderTopColor: c.border }}>
        <SwitchRow
          title={r.auto}
          detail={pair ? r.autoPair : r.autoOne}
          value={rest.autostart}
          onChange={rest.setAutostart}
        />
      </View>
    </Card>
  );
}

/** El tiempo, que también se puede escribir. Mientras se escribe el texto vive aquí; si no se entiende, se descarta. */
function ClockField({ sec, onChange }: { sec: number; onChange: (sec: number) => void }) {
  const c = useTheme();
  const t = useT();
  const r = t.session.rest;
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const typed = draft === null ? null : parseRestText(draft);
    if (typed !== null) onChange(typed);
    setDraft(null);
  };
  const { fontSize, letterSpacing } = font.number;
  return (
    <>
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
        style={withTypeface(
          {
            fontSize,
            letterSpacing,
            color: c.text,
            minHeight: touch - 4,
            width: 100,
            padding: 0,
            borderRadius: radius.sm,
            backgroundColor: draft === null ? 'transparent' : c.control,
          },
          600,
          118,
        )}
      />
      {draft !== null ? (
        <Txt variant="small" muted>
          {r.fieldHint}
        </Txt>
      ) : null}
    </>
  );
}

const STEP = { width: 56, height: 50 };

/** El aro lleno: todavía no corre. */
function Ring() {
  const c = useTheme();
  return (
    <Svg width={64} height={64} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={27} fill="none" stroke={c.accentBright} strokeWidth={8} />
      <Circle cx={32} cy={32} r={5} fill={c.switchOff} />
    </Svg>
  );
}
