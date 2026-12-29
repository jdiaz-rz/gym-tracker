// Una salida que se grabó con GPS: sus números, el dibujo del recorrido y cada kilómetro.
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { type DoneIntervals, getOutingIntervals } from '@/db/intervals';
import { type KnownWayOffer, findKnownWay } from '@/db/known-ways';
import { getOuting, getTrack } from '@/db/outings';
import { outingAchievementsOf } from '@/db/streak';
import type { Earned } from '@/domain/achievements';
import { outingCalories, roundCalories } from '@/domain/calories';
import { capitalize, longDate } from '@/domain/logging';
import { type PathPoint, fitPath, splitsOf } from '@/domain/outing-path';
import { type Outing, distanceText, durationText, speedText } from '@/domain/outings';
import { outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { FreshAchievements } from '@/ui/achievement-parts';
import { Amount, hugeSize } from '@/ui/amount';
import { NeedsWeight, useCalorieWeights } from '@/ui/calories';
import { Icon, type IconName } from '@/ui/icon';
import { IntervalResults } from '@/ui/interval-results';
import { KnownWayCard, KnownWaySwitch } from '@/ui/known-way';
import { LevelUpCard } from '@/ui/level-parts';
import { Wide } from '@/ui/pieces';
import { Button, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RouteDrawing } from '@/ui/route-drawing';
import { SplitRows } from '@/ui/split-rows';
import { useToday } from '@/ui/use-today';
import { OutingWatchCard } from '@/ui/watch-outing';
import { rereadOn } from '@/ui/reread';

type Loaded = {
  outing: Outing;
  path: PathPoint[][];
  climbFromGps: boolean;
  earned: Earned[];
  intervals: DoneIntervals | null;
  known: KnownWayOffer | null;
};

export default function RouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.record.route;
  const [data, setData] = useState<Loaded | null>();
  const today = useToday();
  const weights = useCalorieWeights();
  const seen = useRef(false);
  /** Sube al completar o quitar un tramo sin GPS, para volver a leer. */
  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      rereadOn(version);
      Promise.all([
        getOuting(db, id),
        getTrack(db, id),
        outingAchievementsOf(db, id),
        getOutingIntervals(db, id),
        findKnownWay(db, id),
      ]).then(([outing, track, earned, intervals, known]) => {
        if (!alive) return;
        if (!outing) {
          // Se borró desde «Corregir»: aquí ya no hay nada que ver.
          if (seen.current && router.canGoBack()) router.back();
          else setData(null);
          return;
        }
        seen.current = true;
        setData({
          outing,
          path: track ? fitPath(track.path, outing) : [],
          earned,
          intervals,
          known,
          climbFromGps: !!track && track.climbM !== null && track.climbM === outing.climbM,
        });
      });
      return () => {
        alive = false;
      };
    }, [db, id, version]),
  );

  const sport = outingSport(data?.outing.sport);
  const header = <Stack.Screen options={{ title: k.title }} />;
  if (!data || !sport) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        {header}
        <Txt muted>{data === undefined ? t.today.screen.loading : t.sports.form.missing}</Txt>
      </View>
    );
  }
  const { outing, path, climbFromGps } = data;
  const way = { id, offer: data.known, distanceM: outing.distanceM, onChanged: () => setVersion((n) => n + 1) };
  const splits = splitsOf(path, sport.splitM);
  const distance = distanceText(outing.distanceM ?? 0, t);
  const speed = speedText(outing, sport, t);
  const stats: { icon: IconName; label: string; text: string }[] = [
    { icon: 'rest', label: t.record.time, text: durationText(outing.durationSec) },
  ];
  if (speed) {
    const label = sport.speed === 'ritmo' ? t.sports.form.pace : t.sports.form.speed;
    stats.push({ icon: 'pace', label, text: speed });
  }
  if (outing.climbM !== null) {
    stats.push({ icon: 'climb', label: k.climb, text: k.meters(outing.climbM, climbFromGps) });
  }
  const kcal = roundCalories(outingCalories(outing, sport.effort, weights ?? []) ?? 0);
  if (kcal) {
    stats.push({
      icon: 'calories',
      label: t.calories.about,
      text: t.calories.amount(kcal.toLocaleString(t.common.locale)),
    });
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      {header}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <ScreenTitle room={230} style={{ flex: 1 }}>
          {capitalize(longDate(outing.date, t))}
        </ScreenTitle>
        <View accessible accessibilityRole="image" accessibilityLabel={t.sports.names[sport.id]}>
          <Icon name={sport.icon} size={64} />
        </View>
      </View>
      <View style={{ marginTop: 14 }}>
        <Amount text={distance} size={hugeSize(distance, 72)} unitSize={24} strong />
      </View>
      <View
        style={{
          marginTop: space.lg,
          paddingTop: space.lg,
          borderTopWidth: 1,
          borderTopColor: c.border,
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: space.lg,
          rowGap: space.md,
        }}>
        {stats.map((s) => (
          <View key={s.icon} accessible style={{ flexGrow: 1, flexBasis: stats.length > 2 ? 'auto' : '40%', gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Icon name={s.icon} size={20} />
              <Txt variant="small" muted>
                {s.label}
              </Txt>
            </View>
            <Amount text={s.text} size={stats.length > 2 ? 22 : 24} unitSize={13} />
          </View>
        ))}
      </View>
      {weights?.length === 0 ? <NeedsWeight style={{ marginTop: space.md }} /> : null}
      <KnownWayCard {...way} style={{ marginTop: space.lg }} />
      <OutingWatchCard id={id} style={{ marginTop: space.lg }} />
      <LevelUpCard date={outing.date} today={today} style={{ marginTop: space.lg }} />
      <FreshAchievements earned={data.earned} title={t.achievements.withThis} style={{ marginTop: space.lg }} />

      {path.length ? (
        <>
          <SectionLabel>{k.title}</SectionLabel>
          <RouteDrawing path={path} onOpen={() => router.push({ pathname: '/mapa/[id]', params: { id } })} />
          <KnownWaySwitch {...way} filled={path.flat().some((p) => p.filled)} />
          <Wide style={{ marginTop: space.sm }}>
            <Button
              title={t.image.create}
              icon="gallery"
              kind="light"
              onPress={() => router.push({ pathname: '/imagen/[id]', params: { id } })}
            />
          </Wide>
        </>
      ) : null}
      {data.intervals ? <IntervalResults done={data.intervals} sport={sport} /> : null}
      {/* Un solo pedazo diría lo mismo que el promedio. */}
      {splits.length > 1 ? (
        <>
          <SectionLabel>{k.splits(sport.splitM / 1000)}</SectionLabel>
          <SplitRows splits={splits} sport={sport} />
        </>
      ) : null}

      <Wide style={{ marginTop: space.xl }}>
        <Button
          title={k.fix}
          icon="edit"
          kind="secondary"
          onPress={() => router.push({ pathname: '/salida', params: { id } })}
        />
      </Wide>
    </ScrollView>
  );
}
