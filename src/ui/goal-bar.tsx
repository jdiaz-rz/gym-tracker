// Barra de una meta: carga levantada contra la meta, la marca de dónde debería ir hoy y si va a tiempo.
import { Pressable, View } from 'react-native';

import type { GoalView } from '@/db/progress';
import { loadText, shortDate } from '@/domain/logging';
import { goalStatus } from '@/domain/records';
import { radius, space, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';

export function GoalBar({ view, today, onPress }: { view: GoalView; today: string; onPress: () => void }) {
  const c = useTheme();
  const { goal, exercise, variant, currentKg, reachedOn } = view;
  const unit = variant.unit;
  const w = (kg: number) => `${loadText(kg, unit)} ${unit}`;
  const s = goalStatus(goal, currentKg, today);
  // La barra va de 0 a la meta (85 de 100 kg se ve al 85 %); la rayita marca dónde debería ir hoy.
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const filled = clamp(currentKg / goal.targetKg);
  const expected = s.expectedKg === null ? null : clamp(s.expectedKg / goal.targetKg);

  const days = (n: number) => (n === 1 ? '1 día' : `${n} días`);
  const left = s.daysLeft ?? 0;
  const status =
    s.state === 'lograda'
      ? `¡Lograda${reachedOn ? ` el ${shortDate(reachedOn)}` : ''}!`
      : s.state === 'sin_fecha'
        ? `Te faltan ${w(goal.targetKg - currentKg)} · sin fecha límite`
        : s.state === 'vencida'
          ? `Venció el ${shortDate(goal.deadline!)}`
          : s.state === 'atrasado'
            ? `Vas ${w(s.behindKg)} atrasado · faltan ${days(left)}`
            : `Vas a tiempo · faltan ${days(left)}`;
  const statusColor = s.state === 'atrasado' || s.state === 'vencida' ? c.warning : c.textMuted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Meta ${exercise.name}: ${w(currentKg)} de ${w(goal.targetKg)}. ${status}. Toca para editar.`}
      onPress={onPress}>
      {({ pressed }) => (
        <Card style={{ padding: space.lg, gap: space.sm, opacity: pressed ? 0.75 : 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
            <Txt style={{ fontWeight: '700', flex: 1 }} numberOfLines={1}>
              {exercise.name}
              <Txt variant="small" muted>
                {'  '}
                {variant.name}
              </Txt>
            </Txt>
            <Txt style={{ fontWeight: '700' }}>
              {loadText(currentKg, unit)}
              <Txt variant="small" muted>
                {' '}
                de {w(goal.targetKg)}
              </Txt>
            </Txt>
          </View>
          <View style={{ height: 10, borderRadius: radius.pill, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.round(filled * 100)}%`,
                height: '100%',
                borderRadius: radius.pill,
                backgroundColor: c.accent,
              }}
            />
            {s.state === 'lograda' || expected === null ? null : (
              <View
                style={{
                  position: 'absolute',
                  left: `${expected * 100}%`,
                  top: 0,
                  bottom: 0,
                  width: 2,
                  marginLeft: -1,
                  backgroundColor: c.text,
                }}
              />
            )}
          </View>
          <Txt variant="small" style={{ color: statusColor }}>
            {status}
          </Txt>
        </Card>
      )}
    </Pressable>
  );
}
