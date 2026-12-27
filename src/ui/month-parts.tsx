// Partes del resumen del mes: la comparación con el anterior, las series por músculo, las salidas y su tarjeta en Hoy.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { type MonthData, getMonthOffer, markMonthSeen } from '@/db/month';
import { readMonth } from '@/domain/calendar';
import type { MonthTotals, MuscleSets } from '@/domain/month';
import { distanceText } from '@/domain/outings';
import { outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Card, IconButton, Txt } from '@/ui/primitives';

export const monthTime = (minutes: number, t: Dict) => t.month.time(Math.floor(minutes / 60), minutes % 60);

/** Para el encabezado: desde 10 horas, sin los minutos, que ahí no caben. */
export const shortMonthTime = (minutes: number, t: Dict) =>
  monthTime(minutes < 600 ? minutes : Math.round(minutes / 60) * 60, t);

const ROWS = ['days', 'sets', 'minutes', 'kg', 'records'] as const;

const valueText = (row: (typeof ROWS)[number], n: number, t: Dict) =>
  row === 'minutes' ? monthTime(n, t) : row === 'kg' ? `${n.toLocaleString(t.common.locale)} kg` : String(n);

/** Un renglón con lo que es a la izquierda y el número a la derecha, cada uno con su detalle debajo. */
export function Line({
  first,
  icon,
  title,
  detail,
  value,
  extra,
}: {
  first: boolean;
  icon?: ReactNode;
  title: string;
  detail: string;
  value: string;
  extra: string;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        minHeight: 66,
        paddingVertical: 10,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
      }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        {detail ? (
          <Txt variant="small" muted>
            {detail}
          </Txt>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
          {value}
        </Txt>
        {extra ? (
          <Txt variant="small" muted>
            {extra}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

export function Comparison({ now, before }: { now: MonthTotals; before: MonthTotals }) {
  const t = useT();
  const k = t.month;
  // Con todo anotado de una vez no hay tiempo que comparar.
  const rows = ROWS.filter((row) => row !== 'minutes' || (now.minutes && before.minutes));
  const change = (row: (typeof ROWS)[number]) => {
    const by = now[row] - before[row];
    const text = valueText(row, Math.abs(by), t);
    return by === 0 ? k.same : by > 0 ? k.more(text) : k.less(text);
  };
  return (
    <Card style={{ paddingHorizontal: space.lg }}>
      {rows.map((row, i) => (
        <Line
          key={row}
          first={i === 0}
          title={k.rows[row]}
          detail={k.was(valueText(row, before[row], t))}
          value={valueText(row, now[row], t)}
          extra={change(row)}
        />
      ))}
    </Card>
  );
}

/** Los músculos con una barra que dice cuánto es contra el que más tuvo. */
export function MuscleBars({ muscles, top }: { muscles: MuscleSets[]; top: number }) {
  const c = useTheme();
  const t = useT();
  return (
    <View style={{ gap: space.md }}>
      {muscles.map(({ muscle, total }) => (
        <View key={muscle} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Txt style={{ flex: 1, fontWeight: '600' }}>{t.labels.muscles[muscle]}</Txt>
            <Txt muted>{String(total).replace('.', t.common.decimal)}</Txt>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.border, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.max(2, (total / top) * 100)}%`,
                height: 8,
                borderRadius: 4,
                backgroundColor: c.accent,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

export function MonthOutings({ outings }: { outings: MonthData['outings'] }) {
  const t = useT();
  return (
    <Card style={{ paddingHorizontal: space.lg }}>
      {outings.map(({ sport, totals }, i) => {
        const time = monthTime(Math.round(totals.durationSec / 60), t);
        return (
          <Line
            key={sport}
            first={i === 0}
            icon={<Icon name={outingSport(sport)!.icon} size={32} />}
            title={t.sports.names[sport]}
            detail={t.sports.outings(totals.count)}
            value={totals.distanceM ? distanceText(totals.distanceM, t) : time}
            extra={totals.distanceM ? time : ''}
          />
        );
      })}
    </Card>
  );
}

/** En Hoy, los primeros días del mes: ofrece ver el que acabó. Se va al abrirlo o al quitarla. */
export function MonthOffer({ today }: { today: string }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.month;
  const [key, setKey] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getMonthOffer(db, today).then((m) => alive && setKey(m));
      return () => {
        alive = false;
      };
    }, [db, today]),
  );
  const at = readMonth(key ?? undefined);
  if (!key || !at) return null;
  return (
    <Card style={{ marginTop: space.lg, paddingLeft: space.lg, paddingRight: 6, flexDirection: 'row' }}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/mes/[mes]', params: { mes: key } })}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: 76,
          paddingVertical: space.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Icon name="progress" size={32} />
        <View style={{ flex: 1, gap: 1 }}>
          <Txt variant="subheading">{k.offer(t.common.months[at.month - 1])}</Txt>
          <Txt variant="small" muted>
            {k.offerWhat}
          </Txt>
        </View>
      </Pressable>
      <View style={{ justifyContent: 'center' }}>
        <IconButton
          icon="close"
          label={k.offerClose}
          onPress={() => {
            setKey(null);
            markMonthSeen(db, at.year, at.month);
          }}
        />
      </View>
    </Card>
  );
}
