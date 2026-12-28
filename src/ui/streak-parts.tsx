// La racha de semanas: el número con las últimas semanas, la ventana de la meta y la de las pausas.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { type Streak, loadAchievements, loadStreak, pauseWeek, saveStreakGoal } from '@/db/streak';
import { dayMonth } from '@/domain/logging';
import { type StreakWeek, bestStreak } from '@/domain/streak';
import { addDays, weekStartOf } from '@/domain/week';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Button, Card, Chip, SectionLabel, SmallButton, Txt } from '@/ui/primitives';
import { LinkRow, SwitchRow } from '@/ui/rows';
import { Window } from '@/ui/window';

/** Semanas que se dibujan. */
const SHOWN = 8;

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

/** En Progreso, debajo del calendario. */
export function StreakSection({ today }: { today: string }) {
  const db = useSQLiteContext();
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
  return (
    <>
      <SectionLabel>{t.streak.title}</SectionLabel>
      <Card style={{ paddingTop: 18, paddingHorizontal: space.lg, paddingBottom: space.xs, gap: 14 }}>
        <StreakFigures streak={streak} />
        <LinkRow
          panel="abre"
          icon="cup"
          title={t.achievements.title}
          detail={count === null ? ' ' : t.achievements.detail(count)}
          onPress={() => router.push('/logros')}
        />
      </Card>
    </>
  );
}

export function StreakFigures({ streak }: { streak: Streak }) {
  const c = useTheme();
  const t = useT();
  const k = t.streak;
  const { weeks } = streak;
  const now = weeks.at(-1);
  if (!now) return <Txt muted>{k.none}</Txt>;
  const best = bestStreak(weeks);
  const shown = weeks.slice(-SHOWN);
  const line =
    now.state === 'pausa' ? k.pausedNow : now.state === 'cumplida' ? k.met(now.days) : k.thisWeek(now.days, now.goal);
  return (
    <View style={{ gap: 14 }}>
      <View accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
        <Txt variant="number" style={{ fontSize: 48, lineHeight: 54 }}>
          {now.streak}
        </Txt>
        <Txt muted style={{ flex: 1 }}>
          {k.now(now.streak)}
        </Txt>
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={k.strip(shown.filter((w) => w.state === 'cumplida').length, shown.length)}
        style={{ flexDirection: 'row', gap: 6 }}>
        {shown.map((w) => (
          <Square key={w.monday} week={w} />
        ))}
      </View>
      <View style={{ gap: 2 }}>
        <Txt style={{ fontWeight: '600' }}>{line}</Txt>
        {best > 0 ? (
          <Txt variant="small" muted>
            {best === now.streak ? k.bestNow : k.best(best)}
          </Txt>
        ) : null}
        {shown.some(isNeutral) ? (
          <Txt variant="small" style={{ color: c.textMuted }}>
            {k.neutral}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

const isNeutral = (w: StreakWeek) => w.state === 'pausa' || w.state === 'descarga';

function Square({ week }: { week: StreakWeek }) {
  const c = useTheme();
  const met = week.state === 'cumplida';
  return (
    <View
      style={{
        flex: 1,
        maxWidth: 44,
        height: 28,
        borderRadius: 7,
        backgroundColor: met ? c.accentBright : isNeutral(week) ? c.textFaint : 'transparent',
        borderWidth: met || isNeutral(week) ? 0 : 2,
        borderColor: week.state === 'en_curso' ? c.accentBright : c.border,
      }}
    />
  );
}

/** «Cambiar meta» y «Pausar semana», con sus ventanas. */
export function StreakButtons({ streak, today, onChanged }: { streak: Streak; today: string; onChanged: () => void }) {
  const t = useT();
  const [open, setOpen] = useState<'meta' | 'pausa' | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <SmallButton grow title={t.streak.goal} onPress={() => setOpen('meta')} />
        <SmallButton grow title={t.streak.pause} onPress={() => setOpen('pausa')} />
      </View>
      {open === 'meta' ? <GoalWindow streak={streak} today={today} onChanged={onChanged} onClose={close} /> : null}
      {open === 'pausa' ? <PauseWindow streak={streak} today={today} onChanged={onChanged} onClose={close} /> : null}
    </>
  );
}

type WindowProps = { streak: Streak; today: string; onChanged: () => void; onClose: () => void };

function GoalWindow({ streak, today, onChanged, onClose }: WindowProps) {
  const t = useT();
  const k = t.streak;
  const db = useSQLiteContext();
  const [days, setDays] = useState(streak.goal);
  return (
    <Window title={k.goalTitle} onClose={onClose}>
      <View style={{ marginTop: 14, gap: 14 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <Chip key={n} label={k.goalOf(n)} selected={n === days} onPress={() => setDays(n)} />
          ))}
        </View>
        <Txt variant="small" muted>
          {k.suggested(streak.suggested)} {k.goalNote}
        </Txt>
        <Button
          title={t.common.save}
          onPress={() =>
            saveStreakGoal(db, days, today).then(() => {
              onChanged();
              onClose();
            })
          }
        />
        <Button kind="secondary" title={t.common.cancel} onPress={onClose} />
      </View>
    </Window>
  );
}

function PauseWindow({ streak, today, onChanged, onClose }: WindowProps) {
  const t = useT();
  const k = t.streak;
  const db = useSQLiteContext();
  const monday = weekStartOf(today);
  // La que viene, esta y las últimas que se quedaron cortas.
  const short = streak.weeks.filter((w) => w.monday < monday && (w.state === 'no' || w.state === 'pausa'));
  const list = [
    addDays(monday, 7),
    monday,
    ...short
      .slice(-3)
      .reverse()
      .map((w) => w.monday),
  ];
  const which = { [addDays(monday, 7)]: k.which.luego, [monday]: k.which.esta, [addDays(monday, -7)]: k.which.antes };
  return (
    <Window title={k.pauseTitle} onClose={onClose}>
      <View style={{ marginTop: space.sm, gap: 14 }}>
        <Txt variant="small" muted>
          {k.pauseNote}
        </Txt>
        <View>
          {list.map((m) => {
            const week = streak.weeks.find((w) => w.monday === m);
            const span = k.week(dayMonth(m, t), dayMonth(addDays(m, 6), t));
            const days = week ? k.daysOf(week.days, week.goal) : null;
            return (
              <View key={m} style={{ paddingVertical: space.xs }}>
                <SwitchRow
                  title={which[m] ?? span}
                  detail={[which[m] ? span : null, days].filter(Boolean).join(', ') || undefined}
                  value={streak.paused.has(m)}
                  onChange={(on) => pauseWeek(db, m, on).then(onChanged)}
                />
              </View>
            );
          })}
        </View>
        <Button title={t.summary.ready} onPress={onClose} />
      </View>
    </Window>
  );
}
