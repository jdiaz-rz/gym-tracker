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
import { Icon } from '@/ui/icon';
import { Notice, Pair } from '@/ui/notices';
import { Button, Card, Txt } from '@/ui/primitives';

export const openYear = (year: number) => router.push({ pathname: '/anio/[anio]', params: { anio: String(year) } });

const BARS = 128;

/** Los días entrenados de cada mes. Tocar uno lo marca, y el renglón de abajo lleva a su resumen. */
export function MonthBars({ year, months }: { year: number; months: number[] }) {
  const c = useTheme();
  const t = useT();
  const top = Math.max(1, ...months);
  const best = bestMonth(months);
  // Sin un mejor mes claro, empieza por el último con entrenos.
  const [chosen, setChosen] = useState(best === null ? months.findLastIndex((d) => d > 0) : best - 1);
  return (
    <Card style={{ paddingHorizontal: space.lg, paddingTop: space.lg }}>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {months.map((days, i) => {
          const name = t.common.months[i];
          const on = i === chosen;
          // Un número no cabe dentro de una barra muy baja: va encima.
          const height = days ? Math.max(6, (days / top) * BARS) : 3;
          const inside = height >= 30;
          const figure = days ? (
            <Txt
              variant="small"
              maxFontSizeMultiplier={1.1}
              style={{ fontSize: 13, fontWeight: '600', textAlign: 'center', color: inside ? '#FFFFFF' : c.text }}>
              {days}
            </Txt>
          ) : null;
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={t.year.monthDays(name, days)}
              accessibilityState={{ selected: on, disabled: days === 0 }}
              disabled={days === 0}
              onPress={() => setChosen(i)}
              style={({ pressed }) => ({ flex: 1, gap: space.sm, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ height: BARS, justifyContent: 'flex-end' }}>
                {inside ? null : figure}
                <View
                  style={{
                    height,
                    paddingTop: inside ? 6 : 0,
                    borderRadius: 6,
                    backgroundColor: !days ? c.border : on ? c.accentBright : c.light ? '#6E6E6E' : '#4A4A4A',
                  }}>
                  {inside ? figure : null}
                </View>
              </View>
              <Txt
                variant="small"
                maxFontSizeMultiplier={1.1}
                style={{
                  fontSize: 13,
                  textAlign: 'center',
                  fontWeight: on ? '700' : '400',
                  color: on ? c.text : c.textMuted,
                }}>
                {name[0].toUpperCase()}
              </Txt>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={t.year.seeMonth}
        onPress={() => router.push({ pathname: '/mes/[mes]', params: { mes: monthKey(year, chosen + 1) } })}
        style={({ pressed }) => ({
          minHeight: 64,
          marginTop: space.md,
          paddingVertical: 10,
          borderTopWidth: 1,
          borderTopColor: c.border,
          flexDirection: 'row',
          alignItems: 'center',
          opacity: pressed ? 0.6 : 1,
        })}>
        <View style={{ flex: 1 }}>
          <Txt variant="subheading">{t.year.monthDays(t.common.months[chosen], months[chosen])}</Txt>
          <Txt variant="small" muted>
            {chosen + 1 === best ? t.year.best : t.year.seeMonth}
          </Txt>
        </View>
        <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
      </Pressable>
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
