// Un logro en un renglón, conseguido o por conseguir, y la tarjeta que lo celebra.
import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import type { AchievementKind, Earned, Next } from '@/domain/achievements';
import { fullDayMonth } from '@/domain/logging';
import { OUTING_SPORTS } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';
import { Bar } from '@/ui/week-goal';

const SIZE = 44;

function iconOf(kind: AchievementKind): IconName {
  switch (kind) {
    case 'entrenos':
      return 'gym';
    case 'semanas':
      return 'week';
    case 'records':
      return 'cup';
    case 'kilos':
      return 'plates';
    default:
      return OUTING_SPORTS.find((s) => s.id === kind)!.icon;
  }
}

function Row({ kind, step, on, children }: { kind: AchievementKind; step: number; on: boolean; children: ReactNode }) {
  const c = useTheme();
  const t = useT();
  return (
    <View
      accessible
      style={{ minHeight: 76, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View
        style={{
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          borderWidth: on ? 0 : 2,
          borderColor: c.border,
          backgroundColor: on ? c.accent : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name={iconOf(kind)} size={24} mono color={on ? c.onAccent : c.textFaint} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="subheading">{t.achievements.names[kind](step)}</Txt>
        {children}
      </View>
    </View>
  );
}

export function EarnedRow({ earned: e, today }: { earned: Earned; today: string }) {
  const t = useT();
  return (
    <Row on kind={e.kind} step={e.step}>
      <Txt variant="small" muted>
        {fullDayMonth(e.date, today, t)}
      </Txt>
    </Row>
  );
}

export function NextRow({ next: n }: { next: Next }) {
  const t = useT();
  const k = t.achievements;
  const now = Math.floor(n.now);
  return (
    <Row on={false} kind={n.kind} step={n.step}>
      <Txt variant="small" muted style={{ marginBottom: 6 }}>
        {(n.kind === 'semanas' ? k.bestSoFar : k.now)(now)}
      </Txt>
      <Bar part={n.now / n.step} />
    </Row>
  );
}

/** Lo que se acaba de conseguir: de cada tipo, solo el más alto. */
export function FreshAchievements({
  earned,
  title,
  style,
}: {
  earned: Earned[];
  title: string;
  style?: StyleProp<ViewStyle>;
}) {
  const top = earned.filter((e) => !earned.some((o) => o.kind === e.kind && o.step > e.step));
  if (!top.length) return null;
  return (
    <Card style={[{ paddingTop: 14, paddingHorizontal: space.lg }, style]}>
      <Txt variant="small" muted>
        {title}
      </Txt>
      {top.map((e) => (
        <Row key={e.kind} on kind={e.kind} step={e.step}>
          {null}
        </Row>
      ))}
    </Card>
  );
}
