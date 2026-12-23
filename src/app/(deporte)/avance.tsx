// Pestaña "Progreso" de un deporte: distancia (o tiempo) por semana y mejores marcas; cada marca abre su salida.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { allOutings } from '@/db/outings';
import { dayMonth, shortDate } from '@/domain/logging';
import { type Mark, type WeekTotals, bestMarks, weeklyTotals } from '@/domain/outing-progress';
import { type Outing, distanceText, durationText, speedText } from '@/domain/outings';
import type { OutingSport } from '@/domain/sports';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { useOutingSport } from '@/ui/current-sport';
import { AccentBar, Card, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { WeekBars } from '@/ui/week-bars';

export default function SportProgressScreen() {
  const sport = useOutingSport();
  return <Progress key={sport.id} sport={sport} />;
}

function Progress({ sport }: { sport: ReturnType<typeof useOutingSport> }) {
  const c = useTheme();
  const t = useT();
  const k = t.sports.progress;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const [outings, setOutings] = useState<Outing[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      allOutings(db, sport.id).then((list) => alive && setOutings(list));
      return () => {
        alive = false;
      };
    }, [db, sport.id]),
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar sport={sport.id} />
      <Txt variant="title" style={{ marginTop: space.md }}>
        {t.tabs.progress}
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>
      {outings === null ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : outings.length === 0 ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {k.none}
        </Txt>
      ) : (
        <>
          <SectionLabel>{sport.distance ? k.weeklyDistance : k.weeklyTime}</SectionLabel>
          <Weeks weeks={weeklyTotals(outings, today)} sport={sport} />
          <SectionLabel>{k.marks}</SectionLabel>
          <Marks marks={bestMarks(outings, sport)} sport={sport} />
        </>
      )}
    </ScrollView>
  );
}

function Weeks({ weeks, sport }: { weeks: WeekTotals[]; sport: OutingSport }) {
  const t = useT();
  const k = t.sports.progress;
  // Se recuerda el lunes y no la posición: si cambia la semana, sigue elegida la misma.
  const [chosen, setChosen] = useState<string | null>(null);
  const found = weeks.findIndex((w) => w.monday === chosen);
  const at = found < 0 ? weeks.length - 1 : found;
  const main = (w: WeekTotals) => (sport.distance ? distanceText(w.distanceM, t) : durationText(w.durationSec));
  const name = (i: number) => (i === weeks.length - 1 ? t.sports.log.week : k.weekOf(dayMonth(weeks[i].monday, t)));
  const count = t.sports.outings(weeks[at].count);
  return (
    <Card style={{ padding: space.lg, gap: space.lg }}>
      <View>
        <Txt variant="small" muted>
          {name(at)}
        </Txt>
        <Txt variant="heading">{main(weeks[at])}</Txt>
        <Txt variant="small" muted>
          {sport.distance && weeks[at].count > 0 ? `${count} · ${durationText(weeks[at].durationSec)}` : count}
        </Txt>
      </View>
      <WeekBars
        bars={weeks.map((w, i) => ({
          value: sport.distance ? w.distanceM : w.durationSec,
          label: `${name(i)}: ${main(w)}, ${t.sports.outings(w.count)}`,
        }))}
        selected={at}
        onSelect={(i) => setChosen(weeks[i].monday)}
        format={(v) => (sport.distance ? distanceText(v, t) : durationText(v))}
        from={dayMonth(weeks[0].monday, t)}
        to={dayMonth(weeks.at(-1)!.monday, t)}
      />
    </Card>
  );
}

function markText(m: Mark, sport: OutingSport, t: Dict): { name: string; value: string } {
  const k = t.sports.progress;
  const o = m.outing;
  switch (m.kind) {
    case 'distancia':
      return { name: k.farthest, value: distanceText(o.distanceM ?? 0, t) };
    case 'tiempo':
      return { name: k.longest, value: durationText(o.durationSec) };
    case 'subida':
      return { name: k.highest, value: `${o.climbM} m` };
    case 'rapida':
      return {
        name: (sport.speed === 'ritmo' ? k.bestPace : k.bestSpeed)(m.minM / 1000),
        value: speedText(o, sport, t) ?? '',
      };
  }
}

function Marks({ marks, sport }: { marks: Mark[]; sport: OutingSport }) {
  const c = useTheme();
  const t = useT();
  return (
    <>
      <Card>
        {marks.map((m, i) => {
          const { name, value } = markText(m, sport, t);
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/salida', params: { id: m.outing.id } })}
              style={({ pressed }) => ({
                minHeight: touch,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                paddingHorizontal: space.lg,
                paddingVertical: space.md,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
                opacity: pressed ? 0.75 : 1,
              })}>
              <View style={{ flex: 1 }}>
                <Txt>{name}</Txt>
                <Txt variant="small" muted>
                  {shortDate(m.outing.date, t)}
                </Txt>
              </View>
              <Txt style={{ fontWeight: '700' }}>{value}</Txt>
              <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
            </Pressable>
          );
        })}
      </Card>
      {sport.speed ? (
        <Txt variant="small" style={{ color: c.textFaint, marginTop: space.sm }}>
          {t.sports.progress.averageNote}
        </Txt>
      ) : null}
    </>
  );
}
