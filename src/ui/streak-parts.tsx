// La racha de semanas: la tarjeta de Progreso y el número grande con las barras de las últimas doce.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { type Streak, loadAchievements, loadStreak } from '@/db/streak';
import { type StreakWeek, bestStreak } from '@/domain/streak';
import { useT } from '@/i18n';
import type { Palette } from '@/theme';
import { radius, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { GoalSheet, PauseSheet } from '@/ui/streak-sheets';

/** Semanas que se dibujan en su pantalla y en la tarjeta de Progreso. */
const SHOWN = 12;
const MINI = 8;

export function useStreak(today: string): { streak: Streak | null; reload: () => void } {
  const db = useSQLiteContext();
  const [streak, setStreak] = useState<Streak | null>(null);
  const [version, setVersion] = useState(0);
  useFocusEffect(
    useCallback(() => {
      // `version` cambia con `reload` y fuerza esta recarga.
      if (version < 0) return;
      let alive = true;
      loadStreak(db, today).then((s) => alive && setStreak(s));
      return () => {
        alive = false;
      };
    }, [db, today, version]),
  );
  return { streak, reload: () => setVersion((v) => v + 1) };
}

/** Arriba en «Avance»: lleva a la racha y los logros. */
export function StreakCard({ today, style }: { today: string; style?: StyleProp<ViewStyle> }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const { streak } = useStreak(today);
  const [count, setCount] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!streak) return;
      let alive = true;
      loadAchievements(db, streak.weeks, today).then((a) => alive && setCount(a.earned.length));
      return () => {
        alive = false;
      };
    }, [db, streak, today]),
  );
  if (!streak) return null;
  const now = streak.weeks.at(-1)?.streak ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/logros')}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Card
        style={[
          { minHeight: 76, paddingVertical: space.md, paddingHorizontal: space.lg },
          { flexDirection: 'row', alignItems: 'center', gap: 14 },
          style,
        ]}>
        <Txt variant="number" style={{ fontSize: 44, lineHeight: 50 }}>
          {now}
        </Txt>
        <View style={{ flex: 1 }}>
          <Txt variant="subheading">{t.streak.now(now)}</Txt>
          <Txt variant="small" muted>
            {count === null ? ' ' : t.achievements.count(count)}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {streak.weeks.slice(-MINI).map((w) => (
            <WeekBar key={w.monday} week={w} width={8} height={28} round={2} />
          ))}
        </View>
        <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
      </Card>
    </Pressable>
  );
}

/** El número, sus últimas semanas, lo que falta para que esta cuente y los botones de la meta y la pausa. */
export function StreakPanel({ streak, today, onChanged }: { streak: Streak; today: string; onChanged: () => void }) {
  const t = useT();
  const k = t.streak;
  const [open, setOpen] = useState<'meta' | 'pausa' | null>(null);
  const { weeks } = streak;
  const now = weeks.at(-1);
  const sheet = { streak, today, onChanged, onClose: () => setOpen(null) };
  return (
    <Card style={{ padding: space.lg, gap: space.lg }}>
      {now ? <Figures weeks={weeks} now={now} /> : <Txt muted>{k.none}</Txt>}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button tight kind="secondary" title={k.goal} onPress={() => setOpen('meta')} />
        </View>
        <View style={{ flex: 1 }}>
          <Button tight kind="secondary" title={k.pause} onPress={() => setOpen('pausa')} />
        </View>
      </View>
      {open === 'meta' ? <GoalSheet {...sheet} /> : null}
      {open === 'pausa' ? <PauseSheet {...sheet} /> : null}
    </Card>
  );
}

function Figures({ weeks, now }: { weeks: StreakWeek[]; now: StreakWeek }) {
  const t = useT();
  const k = t.streak;
  const best = bestStreak(weeks);
  const shown = weeks.slice(-SHOWN);
  const gray = shown.filter(isNeutral).length;
  const line =
    now.state === 'pausa'
      ? k.pausedNow
      : now.state === 'cumplida' || now.days >= now.goal
        ? k.met
        : k.missing(now.goal - now.days);
  const more = [
    now.state === 'pausa' ? null : k.soFar(now.days, now.goal),
    best > now.streak ? k.best(best) : best > 1 ? k.bestNow : null,
    gray ? k.neutral(gray) : null,
  ];
  return (
    <View>
      <View accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
        <Txt variant="number" style={{ fontSize: 72, lineHeight: 78 }}>
          {now.streak}
        </Txt>
        <Txt variant="subheading" muted style={{ flex: 1, fontWeight: '400' }}>
          {k.now(now.streak)}
        </Txt>
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={k.strip(shown.filter((w) => w.state === 'cumplida').length, shown.length)}
        style={{ marginTop: space.lg, flexDirection: 'row', gap: 5 }}>
        {shown.map((w, i) => {
          const month = Number(w.monday.slice(5, 7));
          const first = month !== Number(shown[i - 1]?.monday.slice(5, 7));
          return (
            <View key={w.monday} style={{ flex: 1, maxWidth: 44 }}>
              <WeekBar week={w} height={58} round={7} />
              <View style={{ height: 19, marginTop: 5 }}>
                {first ? (
                  <Txt
                    variant="small"
                    muted
                    numberOfLines={1}
                    style={{ position: 'absolute', width: 40, fontSize: 13 }}>
                    {t.common.monthsShort[month - 1].toLowerCase()}
                  </Txt>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
      <Txt variant="subheading" style={{ marginTop: 14 }}>
        {line}
      </Txt>
      <Txt variant="small" muted style={{ marginTop: 3 }}>
        {more.filter(Boolean).join(' ')}
      </Txt>
    </View>
  );
}

const isNeutral = (w: StreakWeek) => w.state === 'pausa' || w.state === 'descarga';

/** Hasta dónde se llena y de qué color. */
function fillOf(w: StreakWeek, c: Palette): { part: number; color: string } {
  if (isNeutral(w)) return { part: 1, color: c.tone('#4A4A4A') };
  if (w.state === 'cumplida') return { part: 1, color: c.accent };
  return { part: w.days / w.goal, color: w.state === 'en_curso' ? c.accentBright : c.tone('#5A2A2A') };
}

/** Una semana: llena si llegó a la meta. La de ahora va con su borde. */
function WeekBar({ week, width, height, round }: { week: StreakWeek; width?: number; height: number; round: number }) {
  const c = useTheme();
  const { part, color } = fillOf(week, c);
  const now = week.state === 'en_curso' && !width;
  return (
    <View
      style={{
        width,
        height,
        borderRadius: Math.min(round, radius.sm),
        backgroundColor: c.tone('#262626'),
        justifyContent: 'flex-end',
        overflow: 'hidden',
      }}>
      <View style={{ height: `${Math.min(1, part) * 100}%`, backgroundColor: color }} />
      {now ? (
        <View
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: Math.min(round, radius.sm),
            borderWidth: 2,
            borderColor: c.text,
          }}
        />
      ) : null}
    </View>
  );
}
