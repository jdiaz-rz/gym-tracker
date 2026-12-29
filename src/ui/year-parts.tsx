// Partes del resumen del año: las barras de los meses, la entrada desde el calendario y su aviso en enero.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { getYearOffer, markYearSeen } from '@/db/year';
import { monthKey } from '@/domain/month';
import { bestMonth } from '@/domain/year';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Notice, Pair } from '@/ui/notices';
import { Button, Card, Txt } from '@/ui/primitives';

export const openYear = (year: number) => router.push({ pathname: '/anio/[anio]', params: { anio: String(year) } });

const BARS = 96;

/** Los días entrenados de cada mes. Tocar uno abre su resumen. */
export function MonthBars({ year, months }: { year: number; months: number[] }) {
  const c = useTheme();
  const t = useT();
  const top = Math.max(1, ...months);
  const best = bestMonth(months);
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {months.map((days, i) => {
          const name = t.common.months[i];
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={t.year.seeMonth(name, days)}
              disabled={days === 0}
              onPress={() => router.push({ pathname: '/mes/[mes]', params: { mes: monthKey(year, i + 1) } })}
              style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ height: BARS + 22, width: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
                {days ? (
                  <Txt variant="small" maxFontSizeMultiplier={1.1} style={{ fontSize: 13, fontWeight: '600' }}>
                    {days}
                  </Txt>
                ) : null}
                <View
                  style={{
                    width: '100%',
                    height: days ? Math.max(4, (days / top) * BARS) : 2,
                    borderTopLeftRadius: 4,
                    borderTopRightRadius: 4,
                    backgroundColor: !days
                      ? c.border
                      : best === null || i === best - 1
                        ? c.accentBright
                        : c.tone('#5C5C5C'),
                  }}
                />
              </View>
              <Txt variant="small" muted maxFontSizeMultiplier={1.1} style={{ fontSize: 13 }}>
                {name[0].toUpperCase()}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      {best ? (
        <Txt variant="small" muted>
          {t.year.best(t.common.months[best - 1], months[best - 1])}
        </Txt>
      ) : null}
    </Card>
  );
}

/** En enero: ofrece ver el año que acabó. Se va al abrirlo o al quitarlo. */
export function YearOffer({ today }: { today: string }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.year;
  const [year, setYear] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getYearOffer(db, today).then((y) => alive && setYear(y));
      return () => {
        alive = false;
      };
    }, [db, today]),
  );
  if (year === null) return null;
  return (
    <Notice id="anio" icon="week" title={k.offer(year)} detail={k.offerWhat}>
      <Pair>
        <Button title={t.month.offerSee} onPress={() => openYear(year)} />
        <Button
          kind="secondary"
          title={t.backup.notNow}
          onPress={() => {
            setYear(null);
            markYearSeen(db, year);
          }}
        />
      </Pair>
    </Notice>
  );
}
