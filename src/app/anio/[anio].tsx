// Resumen de un año de gimnasio (AAAA), con el cuerpo en 3D al empezar y al terminar.
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type YearData, loadYear, markYearSeen } from '@/db/year';
import { dayMonth } from '@/domain/logging';
import { levelOf, pointsOf } from '@/domain/level';
import { bestMonth, readYear, yearRange, yearSpan } from '@/domain/year';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { usePictures } from '@/ui/exercise-picture';
import { useGains } from '@/ui/level-parts';
import { Comparison, MonthOutings, RiseRow, Total, shortMonthTime } from '@/ui/month-parts';
import { Wide } from '@/ui/pieces';
import { Button, Card, IconButton, SectionLabel, Txt } from '@/ui/primitives';
import { UnderClock } from '@/ui/screen-bar';
import { useToday } from '@/ui/use-today';
import { YearBody } from '@/ui/year-body';
import { MonthBars } from '@/ui/year-parts';
import { useFail } from '@/ui/use-fail';

export default function YearRecapScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.year;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { anio } = useLocalSearchParams<{ anio: string }>();
  const year = readYear(anio);
  const [data, setData] = useState<YearData | null>(null);
  const pictures = usePictures();
  const gains = useGains(today);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      if (!year) return;
      let alive = true;
      loadYear(db, year, today)
        .then((d) => alive && setData(d))
        .catch(fail);
      // El que va en curso se puede mirar cuando sea: al acabar se ofrece completo.
      if (yearRange(year).to < today) markYearSeen(db, year);
      return () => {
        alive = false;
      };
    }, [db, year, today, fail]),
  );
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!year || !data) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  const { now, before, months, streak, risen, work } = data.gym;
  const current = yearSpan(year, today)?.current ?? false;
  const last = year - 1;
  const more = before?.days ? now.days - before.days : null;
  const versus =
    more === null ? '' : more > 0 ? k.moreDays(more, last) : more < 0 ? k.lessDays(-more, last) : k.sameCount(last);
  const range = yearRange(year);
  const levelBy = (on: (date: string) => boolean) => levelOf(pointsOf((gains ?? []).filter((g) => on(g.date)))).level;
  const began = levelBy((date) => date < range.from);
  const reached = levelBy((date) => date <= range.to);
  const millions = (n: number) => (n / 1_000_000).toLocaleString(t.common.locale, { maximumFractionDigits: 1 });
  const number = (n: number) => n.toLocaleString(t.common.locale);
  const row = { paddingTop: space.lg, flexDirection: 'row', justifyContent: 'space-between', gap: space.sm } as const;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}>
        <View
          style={{
            backgroundColor: c.surface,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
            paddingTop: insets.top + space.md,
            paddingBottom: 20,
          }}>
          <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
            <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
              <Txt muted style={{ flex: 1 }}>
                {current ? k.soFar : k.of}
              </Txt>
              <IconButton icon="close" label={t.month.close} onPress={close} />
            </View>
            <Txt
              accessibilityRole="header"
              variant="title"
              maxFontSizeMultiplier={1.1}
              style={{ marginTop: 6, fontSize: 64, lineHeight: 70 }}>
              {year}
            </Txt>
            {now.days ? (
              <>
                <Txt variant="heading" style={{ marginTop: space.sm, fontWeight: '400' }}>
                  <Txt variant="heading">{number(now.days)}</Txt> {t.month.days(now.days)}
                </Txt>
                {versus ? (
                  <Txt muted style={{ marginTop: space.xs }}>
                    {versus}
                  </Txt>
                ) : null}
                <View style={[row, { marginTop: space.lg, borderTopWidth: 1, borderTopColor: c.border }]}>
                  <Total value={number(now.sets)} label={t.summary.setsLabel(now.sets)} />
                  {now.minutes ? <Total value={shortMonthTime(now.minutes, t)} label={t.month.timeLabel} /> : null}
                  {now.kg >= 1_000_000 ? (
                    <Total value={millions(now.kg)} extra={` ${k.millions(now.kg)}`} label={k.ofKilos} />
                  ) : now.kg ? (
                    <Total value={number(now.kg)} extra=" kg" label={t.month.kgLabel} />
                  ) : null}
                </View>
                <View style={row}>
                  <Total value={number(now.records)} label={k.records(now.records)} />
                  {streak ? <Total value={number(streak)} label={k.streak(streak)} /> : null}
                  {reached > 1 ? (
                    <Total value={t.level.name(reached)} label={reached > began ? k.levelFrom(began) : k.levelSame} />
                  ) : null}
                </View>
              </>
            ) : (
              <Txt style={{ marginTop: 6, color: c.textSoft }}>{current ? k.nothingYet : k.nothing}</Txt>
            )}
          </View>
        </View>

        <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
          {now.days ? (
            <>
              <SectionLabel>{k.body}</SectionLabel>
              <YearBody body={data.body} work={work} current={current} />

              {bestMonth(months) ? (
                <>
                  <SectionLabel
                    actions={
                      <Txt variant="small" muted>
                        {k.trainedDays}
                      </Txt>
                    }>
                    {k.months}
                  </SectionLabel>
                  <MonthBars year={year} months={months} />
                </>
              ) : null}

              {before?.days ? (
                <>
                  <SectionLabel>{k.versus(last)}</SectionLabel>
                  <Comparison now={now} before={before} last={String(last)} />
                  {current ? (
                    <Txt variant="small" muted style={{ marginTop: space.sm }}>
                      {k.sameDate(dayMonth(today, t))}
                    </Txt>
                  ) : null}
                </>
              ) : null}

              <SectionLabel>{t.month.risen}</SectionLabel>
              {risen.length ? (
                <>
                  <Card style={{ paddingHorizontal: space.lg }}>
                    {risen.map((r, i) => (
                      <RiseRow
                        key={r.lift.variantId}
                        rise={r}
                        picture={pictures?.get(r.lift.exerciseId)}
                        first={i === 0}
                      />
                    ))}
                  </Card>
                  <Txt variant="small" muted style={{ marginTop: space.sm }}>
                    {k.risenNote(last)}
                  </Txt>
                </>
              ) : (
                <Txt muted>{k.noRisen}</Txt>
              )}
            </>
          ) : null}
          {data.outings.length ? (
            <>
              <SectionLabel>{k.outings}</SectionLabel>
              <MonthOutings outings={data.outings} />
            </>
          ) : null}
          {now.days ? (
            <Wide style={{ marginTop: space.xl }}>
              <Button
                title={t.gymImage.create}
                icon="share"
                onPress={() => router.push({ pathname: '/imagen-gym/[cual]', params: { cual: String(year) } })}
              />
            </Wide>
          ) : null}
        </View>
      </ScrollView>
      <UnderClock color={c.surface} />
    </View>
  );
}
