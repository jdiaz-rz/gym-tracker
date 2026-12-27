// El cronómetro de una serie que se mide por tiempo: 5 segundos para ponerse en posición y luego cuenta hasta tocar
// Parar. Vibra al empezar, al llegar al mínimo y al llegar al tope, pero no se detiene solo.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { formatClock } from '@/domain/rest';
import type { RepRange } from '@/domain/routine';
import { READY_SEC, holdAt } from '@/domain/timed';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { ClockRing } from '@/ui/clock-ring';
import { TextButton } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { buzz } from '@/ui/rest-alerts';

const START = [0, 200];
const LEAST = [0, 150, 120, 150];
const TOP = [0, 700, 200, 700];
const AWAKE = 'serie-por-tiempo';

export function HoldTimer({
  startedAt,
  range,
  onStop,
  onCancel,
}: {
  /** Cuándo se tocó Empezar, en milisegundos. */
  startedAt: number;
  /** Lo que toca hoy, en segundos. */
  range: RepRange;
  onStop: (sec: number) => void;
  onCancel: () => void;
}) {
  const c = useTheme();
  const k = useT().session.hold;
  const [now, setNow] = useState(startedAt);
  const hold = holdAt(startedAt, now);
  const { repsMin: least, repsMax: top } = range;
  const sec = hold.phase === 'cuenta' ? hold.sec : null;
  const stage = sec === null ? 0 : sec >= top ? 3 : sec >= least ? 2 : 1;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    // Con la pantalla apagada el celular no avisaría: se deja prendida mientras cuenta.
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    return () => {
      clearInterval(timer);
      deactivateKeepAwake(AWAKE).catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (stage > 0) buzz([START, LEAST, TOP][stage - 1]);
  }, [stage]);

  const stop = () => {
    const end = holdAt(startedAt, Date.now());
    if (end.phase === 'cuenta' && end.sec > 0) onStop(end.sec);
    else onCancel();
  };
  const shown = hold.phase === 'listo' ? String(hold.left) : formatClock(hold.sec);
  const share = hold.phase === 'listo' ? hold.left / READY_SEC : Math.min(1, hold.sec / top);
  return (
    <View style={{ paddingTop: space.sm }}>
      <ClockRing
        label={sec === null ? k.ready : k.counting}
        clock={shown}
        a11y={shown}
        share={share}
        color={sec === null ? c.textMuted : c.accentBright}
        track={c.tone('#262626')}
        soft={c.textMuted}
        mark={sec !== null && least < top ? { at: least / top, color: c.text } : undefined}
      />
      <Txt muted={stage < 2} style={{ textAlign: 'center', marginTop: 14, marginBottom: space.lg }}>
        {stage === 3
          ? k.atTop(formatClock(top))
          : stage === 2
            ? k.atLeast(formatClock(least), formatClock(top))
            : least < top
              ? k.goal(formatClock(least), formatClock(top))
              : k.goalOne(formatClock(top))}
      </Txt>
      {sec === null ? <TextButton title={k.cancel} onPress={onCancel} /> : <Button title={k.stop} onPress={stop} />}
    </View>
  );
}
