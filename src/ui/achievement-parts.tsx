// Los logros: el renglón de cada uno con sus escudos, el que está más cerca y la tarjeta que celebra uno nuevo.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { type AchievementKind, type Earned, type Next, type Row, stepsShown } from '@/domain/achievements';
import { fullDayMonth } from '@/domain/logging';
import { OUTING_SPORTS } from '@/domain/sports';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';
import { Shield } from '@/ui/shield';
import { Bar } from '@/ui/week-goal';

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

/** Lo que falta. Se redondea hacia arriba: nunca «0 km». */
function leftText({ kind, now, step }: Next, t: Dict): string {
  const k = t.achievements.left;
  const left = Math.ceil(step - now);
  return kind in k ? k[kind as keyof typeof k](left) : k.km(left);
}

function KindShield({ kind, height, gray }: { kind: AchievementKind; height: number; gray?: boolean }) {
  return (
    <Shield height={height} gray={gray}>
      <Icon name={iconOf(kind)} size={Math.round(height / 2)} mono="macizo" color={gray ? '#9A9DA2' : '#FFFFFF'} />
    </Shield>
  );
}

/** «El que tienes más cerca», en grande. */
export function NearestCard({ next, style }: { next: Next; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const k = t.achievements;
  return (
    <Card accessible style={[{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.lg }, style]}>
      <KindShield kind={next.kind} height={96} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="small" muted>
          {k.nearest}
        </Txt>
        <Txt variant="heading" style={{ marginBottom: space.sm, fontSize: 22, lineHeight: 27 }}>
          {k.names[next.kind](next.step)}
        </Txt>
        <Bar part={next.now / next.step} />
        <Txt style={{ marginTop: 6, fontWeight: '600' }}>{leftText(next, t)}</Txt>
      </View>
    </Card>
  );
}

const SHIELD = 46;

/** Uno de los logros con sus metas en fila. Al tocarlo dice cuándo se ganó cada una. */
export function KindRow({ row, today }: { row: Row; today: string }) {
  const c = useTheme();
  const t = useT();
  const k = t.achievements;
  const [open, setOpen] = useState(false);
  const { kind, now, steps } = row;
  const won = steps.filter((s) => s.date);
  const next = steps.find((s) => !s.date);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      disabled={!won.length}
      onPress={() => setOpen(!open)}
      style={{ paddingVertical: 14, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name={iconOf(kind)} size={26} />
        <Txt variant="subheading" style={{ flex: 1 }}>
          {k.kinds[kind]}
        </Txt>
        <Txt variant="small" muted>
          {(kind === 'semanas' ? k.yourBest : k.now)(Math.floor(now))}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {stepsShown(steps).map((s) => {
          const here = s === next;
          return (
            <View key={s.step} style={{ flex: 1, alignItems: 'center' }}>
              {s.date ? (
                <Shield height={SHIELD}>
                  <Icon name="check" size={20} color="#FFFFFF" mono />
                </Shield>
              ) : (
                <View style={{ opacity: here ? 1 : 0.45 }}>
                  <KindShield gray kind={kind} height={SHIELD} />
                </View>
              )}
              <View style={{ width: 28, height: 5, marginTop: 3, borderRadius: 3, overflow: 'hidden' }}>
                {here ? (
                  <View style={{ flex: 1, backgroundColor: c.border }}>
                    <View
                      style={{ width: `${(now / s.step) * 100}%`, height: '100%', backgroundColor: c.accentBright }}
                    />
                  </View>
                ) : null}
              </View>
              <Txt
                variant="small"
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.05}
                style={{ marginTop: 4, fontWeight: '600', color: s.date || here ? c.text : c.textFaint }}>
                {k.step(s.step)}
              </Txt>
            </View>
          );
        })}
      </View>
      {open ? (
        <View style={{ gap: 6 }}>
          {won.map((s) => (
            <View key={s.step} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
              <Txt variant="small">{k.names[kind](s.step)}</Txt>
              <Txt variant="small" muted>
                {fullDayMonth(s.date!, today, t)}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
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
  const c = useTheme();
  const t = useT();
  const top = earned.filter((e) => !earned.some((o) => o.kind === e.kind && o.step > e.step));
  if (!top.length) return null;
  return (
    <View style={[{ gap: space.sm }, style]}>
      {top.map((e) => (
        <Pressable
          key={e.kind}
          accessibilityRole="button"
          onPress={() => router.push('/logros')}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
          <Card style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.xl }}>
            <View style={{ width: 76, alignItems: 'center' }}>
              <KindShield kind={e.kind} height={68} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="small" muted>
                {title}
              </Txt>
              <Txt variant="heading">{t.achievements.names[e.kind](e.step)}</Txt>
            </View>
            <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
          </Card>
        </Pressable>
      ))}
    </View>
  );
}
