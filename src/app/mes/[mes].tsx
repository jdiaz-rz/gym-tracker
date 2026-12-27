// Resumen de un mes de gimnasio (AAAA-MM), comparado con el anterior, con las salidas de los otros deportes.
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type MonthData, loadMonth, markMonthSeen } from '@/db/month';
import { monthRange, readMonth, shiftMonth } from '@/domain/calendar';
import { dayMonth } from '@/domain/logging';
import { monthSpan, muscleEdges } from '@/domain/month';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyOfDay } from '@/ui/body-mini';
import { Comparison, MonthOutings, MuscleBars, shortMonthTime } from '@/ui/month-parts';
import { Wide } from '@/ui/pieces';
import { Button, Card, IconButton, SectionLabel, Txt } from '@/ui/primitives';
import { FIGURE_GAP, Figure, RecordRow } from '@/ui/summary-parts';
import { useToday } from '@/ui/use-today';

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
  useFocusEffect(
    useCallback(() => {
      const month = readMonth(mes);
      if (!month) return;
      let alive = true;
      loadMonth(db, month.year, month.month, today).then((d) => alive && setData(d));
      // El que va en curso se puede mirar cada día: al cerrar se vuelve a ofrecer completo.
      if (monthRange(month.year, month.month).to < today) markMonthSeen(db, month.year, month.month);
      return () => {
        alive = false;
      };
    }, [db, mes, today]),
  );
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!at || !data) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  const { now, before, risen, work } = data.gym;
  const current = monthSpan(at.year, at.month, today)?.current ?? false;
  const last = t.common.months[shiftMonth(at.year, at.month, -1).month - 1];
  const { most, least, none } = muscleEdges(work);

  return (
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
          {/* El cuerpo empieza debajo del nombre: «Septiembre» ocupa casi todo el ancho. */}
          <View
            style={{
              marginRight: -space.xl,
              paddingRight: space.xl,
              minHeight: now.days ? 292 : 0,
              overflow: 'hidden',
            }}>
            {now.days ? (
              <View style={{ position: 'absolute', right: space.sm, top: 116 }}>
                <BodyOfDay lit={new Set(most.slice(0, 3).map((m) => m.muscle))} short legsTop={-190} />
              </View>
            ) : null}
            <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
              <Txt style={{ flex: 1, color: c.textSoft }}>{current ? k.soFar(at.year) : String(at.year)}</Txt>
              <IconButton icon="close" label={k.close} onPress={close} />
            </View>
            <Txt
              accessibilityRole="header"
              variant="hero"
              style={{ marginTop: 20, paddingRight: space.xl }}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {t.common.months[at.month - 1]}
            </Txt>
            {now.days ? (
              <View style={{ marginTop: 22 }}>
                <Txt variant="hero" style={{ fontSize: 58, lineHeight: 62, letterSpacing: -1.2 }}>
                  {now.days}
                </Txt>
                <Txt style={{ color: c.textSoft }}>{k.days(now.days)}</Txt>
              </View>
            ) : (
              <Txt style={{ marginTop: 6, color: c.textSoft }}>{current ? k.nothingYet : k.nothing}</Txt>
            )}
          </View>
          {now.days ? (
            <View
              style={{
                marginTop: 20,
                paddingTop: space.lg,
                borderTopWidth: 1,
                borderTopColor: c.border,
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: FIGURE_GAP,
              }}>
              <Figure small first value={String(now.sets)} label={t.summary.setsLabel(now.sets)} />
              {now.minutes ? <Figure small value={shortMonthTime(now.minutes, t)} label={k.timeLabel} /> : null}
              {now.kg ? (
                <Figure small value={now.kg.toLocaleString(t.common.locale)} extra=" kg" label={k.kgLabel} />
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      <View style={[contentWidth, { paddingHorizontal: space.xl }]}>
        {now.days ? (
          <>
            <SectionLabel>{k.versus(last)}</SectionLabel>
            {before?.totals.days ? (
              <>
                <Comparison now={now} before={before.totals} />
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
                  <RecordRow key={r.lift.variantId} quiet record={r} first={i === 0} />
                ))}
              </Card>
            ) : (
              <Txt muted>{k.noRisen}</Txt>
            )}
            <Txt variant="small" muted style={{ marginTop: space.sm }}>
              {risen.length ? `${k.records(now.records)} ${k.risenNote(last)}` : k.records(now.records)}
            </Txt>

            <SectionLabel>{least.length ? k.most : k.muscles}</SectionLabel>
            <MuscleBars muscles={most} top={most[0].total} />
            {least.length ? (
              <>
                <SectionLabel>{k.least}</SectionLabel>
                <MuscleBars muscles={least} top={most[0].total} />
              </>
            ) : null}
            <Txt variant="small" muted style={{ marginTop: space.md }}>
              {[none.length ? k.none(none.map((m) => t.labels.muscles[m]).join(', ')) : '', k.howCounted]
                .filter(Boolean)
                .join(' ')}
            </Txt>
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
              icon="gallery"
              kind="secondary"
              onPress={() => router.push({ pathname: '/imagen-gym/[cual]', params: { cual: mes } })}
            />
          </Wide>
        ) : null}
      </View>
    </ScrollView>
  );
}
