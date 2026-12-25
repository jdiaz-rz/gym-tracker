// Encabezado de Hoy: el día con su cuerpo encendido, cuánto es y el botón para empezar o seguir.
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { DayProgress } from '@/db/session';
import type { Muscle } from '@/domain/anatomy';
import { currentExercise, nameToday } from '@/domain/rest';
import { type RoutineDay, formatRest } from '@/domain/routine';
import { useT } from '@/i18n';
import { ZoneContext, contentWidth, radius, space, useTheme } from '@/theme';
import { BodyOfDay, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { commonRest } from '@/ui/day-plan';
import { Icon } from '@/ui/icon';
import { Button, Txt } from '@/ui/primitives';
import { TopBar } from '@/ui/top-bar';

const NONE = new Set<Muscle>();

export function TodayHeader({
  dateLabel,
  title,
  text,
  day,
  progress,
  extras,
  skipped,
  onSummary,
  onOpen,
}: {
  dateLabel: string;
  title: string;
  /** Sin entrenamiento: lo que se dice en vez de los números del día. */
  text?: string;
  /** Lo que toca hoy, o null si es descanso. */
  day: RoutineDay | null;
  progress: DayProgress | undefined;
  /** Ejercicios sumados de otro día. */
  extras: number;
  /** El día que se saltó hoy: su cuerpo va apagado y se puede deshacer. */
  skipped?: { day: RoutineDay; onUndo: () => void };
  onSummary: () => void;
  onOpen: (scheduledId: string) => void;
}) {
  const c = useTheme();
  const t = useT();
  const s = t.today.screen;
  const insets = useSafeAreaInsets();
  const muscleOf = useMuscleOf();
  // En un descanso va el cuerpo sin nada encendido.
  const shown = day ?? skipped?.day;
  const lit = shown ? musclesOf(shown, muscleOf) : text ? NONE : null;

  const sets = day?.exercises.reduce((n, e) => n + e.sets, 0) ?? 0;
  const done = day?.exercises.reduce((n, e) => n + Math.min(e.sets, progress?.[e.id]?.done ?? 0), 0) ?? 0;
  const rest = day ? commonRest(day) : null;
  const next = day && progress ? currentExercise(day.exercises, progress) : null;
  const finished = !!day && !!progress && sets > 0 && !next;
  const lines = day
    ? [
        t.common.exercises(day.exercises.length),
        done ? t.today.plan.doneOf(done, sets) : t.common.sets(sets),
        rest === null ? null : s.rest(formatRest(rest, t)),
        extras ? s.addedFromOther(extras) : null,
      ].filter(Boolean)
    : text
      ? [text]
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
        {lit && (lit.size || !day) ? (
          <View style={{ position: 'absolute', right: 0, top: 48, opacity: skipped ? 0.55 : 1 }}>
            <BodyOfDay lit={lit} short={finished} />
          </View>
        ) : null}
        {/* El encabezado es una tarjeta más, aunque llegue de lado a lado. */}
        <ZoneContext value="card">
          <TopBar label={dateLabel} />
        </ZoneContext>
        <Txt
          accessibilityRole="header"
          variant="hero"
          style={[
            { marginTop: day || text ? space.xxl : space.xl },
            text ? { maxWidth: 210, fontSize: 36, lineHeight: 38 } : null,
          ]}>
          {/* Un nombre doble («Brazo/Hombro») va en dos líneas, para dejarle sitio al cuerpo. */}
          {title.replace(/\s*\/\s*/g, '/\n')}
        </Txt>
        {lines.length ? (
          <Txt
            style={{
              marginTop: space.lg,
              marginBottom: text ? (skipped ? 34 : 44) : 0,
              maxWidth: 210,
              color: c.textSoft,
              lineHeight: 23,
            }}>
            {lines.join('\n')}
          </Txt>
        ) : null}
        {skipped ? (
          <ZoneContext value="panel">
            {/* Con fondo, para que el cuerpo no se vea a través. */}
            <View style={{ borderRadius: radius.lg, backgroundColor: c.surface }}>
              <Button kind="secondary" title={s.undo} onPress={skipped.onUndo} />
            </View>
          </ZoneContext>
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
            <Icon name="go" size={18} color={c.onAccent} />
          </Pressable>
        ) : finished ? (
          <View style={{ marginTop: 30, gap: 14 }}>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.accentBright }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="cup" size={30} />
              <Txt variant="subheading" style={{ flex: 1 }}>
                {t.session.rest.allDone}
              </Txt>
            </View>
            <View style={{ marginTop: 2 }}>
              <Button title={s.seeSummary} onPress={onSummary} />
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}
