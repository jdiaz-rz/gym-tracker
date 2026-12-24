// Una salida que se grabó con GPS: sus números, el dibujo del recorrido y cada kilómetro.
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getOuting, getTrack } from '@/db/outings';
import { capitalize, longDate } from '@/domain/logging';
import { type PathPoint, fitPath, splitsOf } from '@/domain/outing-path';
import { type Outing, distanceText, durationText, speedText } from '@/domain/outings';
import { outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { BigAmount } from '@/ui/outing-list';
import { Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RouteDrawing } from '@/ui/route-drawing';
import { SplitRows } from '@/ui/split-rows';

type Loaded = { outing: Outing; path: PathPoint[][]; climbFromGps: boolean };

export default function RouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.record.route;
  const [data, setData] = useState<Loaded | null>();
  const seen = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([getOuting(db, id), getTrack(db, id)]).then(([outing, track]) => {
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
          climbFromGps: !!track && track.climbM !== null && track.climbM === outing.climbM,
        });
      });
      return () => {
        alive = false;
      };
    }, [db, id]),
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
  const splits = splitsOf(path, sport.splitM);
  const stats: { icon: IconName; label: string; text: string | null; note?: string }[] = [
    { icon: 'rest', label: t.record.time, text: durationText(outing.durationSec) },
    {
      icon: 'pace',
      label: sport.speed === 'ritmo' ? t.sports.form.pace : t.sports.form.speed,
      text: speedText(outing, sport, t),
    },
    {
      icon: 'climb',
      label: k.climb,
      text: outing.climbM === null ? null : `${outing.climbM} m`,
      note: climbFromGps ? k.approx : undefined,
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      {header}
      <ScreenTitle style={{ marginBottom: 18 }}>{capitalize(longDate(outing.date, t))}</ScreenTitle>
      <Card style={{ padding: space.lg, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <BigAmount text={distanceText(outing.distanceM ?? 0, t)} />
          <View accessible accessibilityRole="image" accessibilityLabel={t.sports.names[sport.id]}>
            <Icon name={sport.icon} size={56} />
          </View>
        </View>
        {stats.map((s) =>
          s.text ? (
            <View
              key={s.icon}
              accessible
              style={{
                minHeight: 48,
                borderTopWidth: 1,
                borderTopColor: c.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
              }}>
              <Icon name={s.icon} size={24} />
              <Txt style={{ flex: 1 }}>
                {s.label}
                {s.note ? <Txt variant="small" muted>{`  ${s.note}`}</Txt> : null}
              </Txt>
              <Txt variant="subheading">{s.text}</Txt>
            </View>
          ) : null,
        )}
      </Card>

      {path.length ? (
        <>
          <SectionLabel>{k.title}</SectionLabel>
          <RouteDrawing path={path} />
          <Wide style={{ marginTop: space.md }}>
            <Button
              title={t.image.create}
              icon="gallery"
              kind="light"
              onPress={() => router.push({ pathname: '/imagen/[id]', params: { id } })}
            />
          </Wide>
        </>
      ) : null}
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
