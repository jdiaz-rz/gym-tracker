// En la hoja de un ejercicio: elegir su descanso (−/+) y, en modo manual, arrancarlo con un botón.
import { Pressable, StyleSheet, View } from 'react-native';

import { REST_STEP_SEC, formatClock } from '@/domain/rest';
import { type ScheduledExercise, formatRest } from '@/domain/routine';
import { radius, space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';

import { useRestTimer } from './rest-timer';

export function RestControl({ ex, exerciseName }: { ex: ScheduledExercise; exerciseName: string }) {
  const c = useTheme();
  const rest = useRestTimer();
  const sec = rest.restOf(ex);

  const step = (label: string, a11y: string, delta: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => rest.setRest(ex.id, sec + delta)}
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
            Descanso
          </Txt>
          <Txt variant="small" style={{ color: c.textFaint }}>
            Tu rutina: {formatRest(ex.restMinSec, ex.restMaxSec)}
          </Txt>
        </View>
        {step('−', 'Restar 30 segundos al descanso', -REST_STEP_SEC)}
        <Txt
          accessibilityLabel={`Descanso de ${formatClock(sec)}`}
          style={{ fontSize: 22, fontWeight: '800', minWidth: 64, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
          {formatClock(sec)}
        </Txt>
        {step('+', 'Sumar 30 segundos al descanso', REST_STEP_SEC)}
      </View>
      {rest.autostart ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          Automático: empieza al guardar una serie.
        </Txt>
      ) : (
        <Button kind="secondary" title={`Descansar ${formatClock(sec)}`} onPress={() => rest.start(ex, exerciseName)} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  step: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
