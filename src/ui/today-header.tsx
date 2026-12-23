// Encabezado de Hoy: el día con su cuerpo encendido, cuánto es y el botón para empezar o seguir.
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { DayProgress } from '@/db/session';
import { currentExercise, nameToday } from '@/domain/rest';
import { type RoutineDay, formatRest } from '@/domain/routine';
import { useT } from '@/i18n';
import { contentWidth, radius, space, useTheme } from '@/theme';
import { BodyOfDay, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { commonRest } from '@/ui/day-plan';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';
import { TopBar } from '@/ui/top-bar';

export function TodayHeader({
  dateLabel,
  title,
  day,
  progress,
  extras,
  onOpen,
}: {
  dateLabel: string;
  title: string;
  /** Lo que toca hoy, o null si es descanso. */
  day: RoutineDay | null;
  progress: DayProgress | undefined;
  /** Ejercicios sumados de otro día. */
  extras: number;
  onOpen: (scheduledId: string) => void;
}) {
  const c = useTheme();
  const t = useT();
  const s = t.today.screen;
  const insets = useSafeAreaInsets();
  const muscleOf = useMuscleOf();
  const lit = day ? musclesOf(day, muscleOf) : null;

  const sets = day?.exercises.reduce((n, e) => n + e.sets, 0) ?? 0;
  const done = day?.exercises.reduce((n, e) => n + Math.min(e.sets, progress?.[e.id]?.done ?? 0), 0) ?? 0;
  const rest = day ? commonRest(day) : null;
  const next = day && progress ? currentExercise(day.exercises, progress) : null;
  const lines = day
    ? [
        t.common.exercises(day.exercises.length),
        done ? t.today.plan.doneOf(done, sets) : t.common.sets(sets),
        rest === null ? null : s.rest(formatRest(rest, t)),
        extras ? s.addedFromOther(extras) : null,
      ].filter(Boolean)
    : [];

  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
        paddingTop: insets.top + space.md,
        paddingBottom: space.xl,
        overflow: 'hidden',
      }}>
      <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
        {lit?.size ? (
          <View style={{ position: 'absolute', right: 0, top: 48 }}>
            <BodyOfDay lit={lit} />
          </View>
        ) : null}
        <TopBar label={dateLabel} />
        <Txt accessibilityRole="header" variant="hero" style={{ marginTop: day ? space.xxl : space.xl }}>
          {/* Un nombre doble («Brazo/Hombro») va en dos líneas, para dejarle sitio al cuerpo. */}
          {title.replace(/\s*\/\s*/g, '/\n')}
        </Txt>
        {lines.length ? (
          <Txt style={{ marginTop: space.lg, color: c.textSoft, lineHeight: 23 }}>{lines.join('\n')}</Txt>
        ) : null}
        {next ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpen(next.id)}
            style={({ pressed }) => ({
              minHeight: 58,
              marginTop: space.xl,
              paddingVertical: space.sm,
              paddingLeft: space.xl,
              paddingRight: 20,
              borderRadius: radius.md + 2,
              backgroundColor: c.accent,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              opacity: pressed ? 0.8 : 1,
            })}>
            <Txt variant="subheading" style={{ flex: 1, color: c.onAccent }}>
              {(done ? s.goOn : s.start)(nameToday(next, progress!))}
            </Txt>
            <Icon name="play" color={c.onAccent} mono />
          </Pressable>
        ) : day && progress && sets ? (
          <Txt variant="subheading" style={{ marginTop: space.xl }}>
            {t.session.rest.allDone}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}
