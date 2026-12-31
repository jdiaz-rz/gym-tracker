// Resumen de un mes de gimnasio (AAAA-MM), comparado con el anterior, con las salidas de los otros deportes.
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type MonthData, loadMonth, markMonthSeen } from '@/db/month';
import { monthRange, readMonth, shiftMonth } from '@/domain/calendar';
import { dayMonth } from '@/domain/logging';
import { monthSpan, muscleTotals, trainedDates } from '@/domain/month';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyOfDay } from '@/ui/body-mini';
import { usePictures } from '@/ui/exercise-picture';
import { MonthDays } from '@/ui/month-days';
import { Comparison, MonthOutings, MuscleBars, RiseRow, Total, shortMonthTime } from '@/ui/month-parts';
import { Wide } from '@/ui/pieces';
import { Button, Card, IconButton, SectionLabel, Txt } from '@/ui/primitives';
import { UnderClock } from '@/ui/screen-bar';
import { useToday } from '@/ui/use-today';
import { useFail } from '@/ui/use-fail';

export default function MonthScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.month;
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { mes } = useLocalSearchParams<{ mes: string }>();
  const at = readMonth(mes);
  const [data, setData] = useState<MonthData | null>(null);
  const pictures = usePictures();
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      const month = readMonth(mes);
      if (!month) return;
      let alive = true;
      loadMonth(db, month.year, month.month, today)
        .then((d) => alive && setData(d))
        .catch(fail);
      // El que va en curso se puede mirar cada día: al cerrar se vuelve a ofrecer completo.
      if (monthRange(month.year, month.month).to < today) markMonthSeen(db, month.year, month.month);
      return () => {
        alive = false;
      };
    }, [db, mes, today, fail]),
  );
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!at || !data) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  const { now, before, risen, work } = data.gym;
  const current = monthSpan(at.year, at.month, today)?.current ?? false;
  const last = t.common.months[shiftMonth(at.year, at.month, -1).month - 1];
  const name = t.common.months[at.month - 1];
  const { done, none } = muscleTotals(work);
  const days = trainedDates(data.lifts, monthRange(at.year, at.month));
  const more = before?.totals.days ? now.days - before.totals.days : null;
  const versus =
    more === null ? '' : more > 0 ? k.moreDays(more, last) : more < 0 ? k.lessDays(-more, last) : k.sameCount(last);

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
            overflow: 'hidden',
          }}>
          <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
            <View style={{ marginRight: -space.xl, paddingRight: space.xl, minHeight: now.days ? 292 : 0 }}>
              {now.days ? (
                <View style={{ position: 'absolute', right: -9, bottom: 0 }}>
                  <BodyOfDay lit={new Set(done.slice(0, 3).map((m) => m.muscle))} short legsTop={-190} />
                </View>
              ) : null}
              <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
                <Txt muted style={{ flex: 1 }}>
                  {current ? k.soFar(at.year) : k.of(at.year)}
                </Txt>
                <IconButton icon="close" label={k.close} onPress={close} />
              </View>
              {/* Tamaño fijo: con el que se ajusta solo, Android partía «Noviembre». Así «Septiembre» no toca el cuerpo. */}
              <Txt
                accessibilityRole="header"
                variant="title"
                numberOfLines={1}
                maxFontSizeMultiplier={1.1}
                style={{ marginTop: 6, fontSize: 35, lineHeight: 40 }}>
                {name}
              </Txt>
              {now.days ? (
                <View style={{ marginTop: 18, marginBottom: 22 }}>
                  <Txt variant="number" maxFontSizeMultiplier={1.1} style={{ fontSize: 84, lineHeight: 90 }}>
                    {now.days}
                  </Txt>
                  <Txt variant="subheading" style={{ marginTop: 2, fontWeight: '400', color: c.textSoft }}>
                    {k.days(now.days)}
                  </Txt>
                  {versus ? (
                    <Txt muted style={{ marginTop: 6 }}>
                      {versus}
                    </Txt>
                  ) : null}
                </View>
              ) : (
                <Txt style={{ marginTop: 6, color: c.textSoft }}>{current ? k.nothingYet : k.nothing}</Txt>
              )}
            </View>
            {now.days ? (
              <View
                style={{
                  paddingTop: space.lg,
                  borderTopWidth: 1,
                  borderTopColor: c.border,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  gap: space.sm,
                }}>
                <Total value={now.sets.toLocaleString(t.common.locale)} label={t.summary.setsLabel(now.sets)} />
                {now.minutes ? <Total value={shortMonthTime(now.minutes, t)} label={k.timeLabel} /> : null}
                {now.kg ? <Total value={now.kg.toLocaleString(t.common.locale)} extra=" kg" label={k.kgLabel} /> : null}
              </View>
            ) : null}
          </View>
        </View>

        <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
          {now.days ? (
            <>
              <SectionLabel>{k.yourDays}</SectionLabel>
              <Card
                accessible
                accessibilityRole="image"
                accessibilityLabel={k.daysOf(name, [...days].map((d) => Number(d.slice(8))).join(', '))}
                style={{ padding: space.lg }}>
                <MonthDays year={at.year} month={at.month} height={34} today={today} done={(d) => days.has(d)} />
              </Card>

              <SectionLabel>{k.versus(last)}</SectionLabel>
              {before?.totals.days ? (
                <>
                  <Comparison now={now} before={before.totals} last={last} />
                  {current ? (
                    <Txt variant="small" muted style={{ marginTop: space.sm }}>
                      {k.sameDays(Number(today.slice(8)))}
                    </Txt>
                  ) : null}
                </>
              ) : (
                <Txt muted>{before ? k.noneBefore(last) : data.first ? k.tooNew(dayMonth(data.first, t)) : ''}</Txt>
              )}

              <SectionLabel>{k.risen}</SectionLabel>
              {risen.length ? (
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
              ) : (
                <Txt muted>{k.noRisen}</Txt>
              )}
              <Txt variant="small" muted style={{ marginTop: space.sm }}>
                {[before?.totals.days ? '' : k.records(now.records), risen.length ? k.risenNote(last) : '']
                  .filter(Boolean)
                  .join(' ')}
              </Txt>

              <SectionLabel>{k.muscles}</SectionLabel>
              <MuscleBars
                muscles={done}
                note={[
                  none.length
                    ? k.none(none.map((m) => t.labels.muscles[m]).join(', '))
                    : k.leastWork(t.labels.muscles[done[done.length - 1].muscle]),
                  k.howCounted,
                ].join(' ')}
              />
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
                onPress={() => router.push({ pathname: '/imagen-gym/[cual]', params: { cual: mes } })}
              />
            </Wide>
          ) : null}
        </View>
      </ScrollView>
      <UnderClock color={c.surface} />
    </View>
  );
}
