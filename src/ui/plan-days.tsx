// Los días del plan de salidas: los que ya tienen una y los que quedan para agregar.
import { Pressable, View } from 'react-native';

import { type PlannedOuting, amountText } from '@/domain/outing-plan';
import type { Weekday } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Wide } from '@/ui/pieces';
import { KIND_ICON } from '@/ui/plan-kind';
import { Card, Txt } from '@/ui/primitives';

/** Los días con salida, con lo que toca en el gimnasio. */
export function PlannedDays({
  plan,
  gym,
  onPress,
}: {
  plan: PlannedOuting[];
  gym: (day: Weekday) => string | undefined;
  onPress: (day: Weekday) => void;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <Card style={{ paddingHorizontal: space.lg }}>
      {plan.map((p, i) => (
        <Pressable
          key={p.weekday}
          accessibilityRole="button"
          onPress={() => onPress(p.weekday)}
          style={({ pressed }) => ({
            minHeight: 70,
            paddingVertical: 11,
            borderTopWidth: i ? 1 : 0,
            borderTopColor: c.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
            opacity: pressed ? 0.6 : 1,
          })}>
          <Icon name={KIND_ICON[p.kind]} size={26} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading">{t.common.weekdays[p.weekday]}</Txt>
            {gym(p.weekday) ? (
              <Txt variant="small" muted>
                {gym(p.weekday)}
              </Txt>
            ) : null}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt variant="subheading">{amountText(p, t)}</Txt>
            <Txt variant="small" muted>
              {t.plan.kinds[p.kind]}
            </Txt>
          </View>
          <Icon name="edit" size={22} />
        </Pressable>
      ))}
    </Card>
  );
}

/** Los días sin salida, de a dos por fila. */
export function FreeDays({
  days,
  gym,
  onPress,
}: {
  days: Weekday[];
  gym: (day: Weekday) => string | undefined;
  onPress: (day: Weekday) => void;
}) {
  const c = useTheme();
  const t = useT();
  const rows = Array.from({ length: Math.ceil(days.length / 2) }, (_, i) => days.slice(i * 2, i * 2 + 2));
  return (
    <Wide style={{ gap: space.sm }}>
      {rows.map((row) => (
        <View key={row[0]} style={{ flexDirection: 'row', gap: space.sm }}>
          {row.map((day) => (
            <Pressable
              key={day}
              accessibilityRole="button"
              onPress={() => onPress(day)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 68,
                paddingVertical: 10,
                paddingLeft: space.lg,
                paddingRight: space.md,
                borderWidth: 1,
                borderColor: c.tone('#2F2F2F'),
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
                opacity: pressed ? 0.6 : 1,
              })}>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '600' }}>{t.common.weekdays[day]}</Txt>
                {gym(day) ? (
                  <Txt variant="small" muted style={{ fontSize: 13 }}>
                    {/* Un nombre doble («Pecho/Espalda») se parte en la barra, no a mitad de palabra. */}
                    {gym(day)!.replace(/\//g, '/\u200B')}
                  </Txt>
                ) : null}
              </View>
              <Icon name="add" size={20} color={c.textMuted} />
            </Pressable>
          ))}
          {/* Con el mismo aire que un botón, para que el último no quede más ancho. */}
          {row.length < 2 ? <View style={{ flex: 1, paddingHorizontal: 15 }} /> : null}
        </View>
      ))}
    </Wide>
  );
}
