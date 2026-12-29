// Partes del resumen del mes: la comparación con el anterior, las series por músculo, las salidas y su tarjeta en Hoy.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { type MonthData, getMonthOffer, loadMonth, markMonthSeen } from '@/db/month';
import type { Picture } from '@/db/pictures';
import { readMonth } from '@/domain/calendar';
import { loadText, summarizeSets } from '@/domain/logging';
import type { MonthTotals, MuscleSets } from '@/domain/month';
import { distanceText } from '@/domain/outings';
import { outingSport } from '@/domain/sports';
import type { DayRecord } from '@/domain/summary';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { ExercisePicture } from '@/ui/exercise-picture';
import { Notice, Pair } from '@/ui/notices';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { gain, openProgress } from '@/ui/summary-parts';

export const monthTime = (minutes: number, t: Dict) => t.month.time(Math.floor(minutes / 60), minutes % 60);

/** Para el encabezado: desde 10 horas, sin los minutos, que ahí no caben. */
export const shortMonthTime = (minutes: number, t: Dict) =>
  monthTime(minutes < 600 ? minutes : Math.round(minutes / 60) * 60, t);

/** Uno de los tres números del encabezado. */
export function Total({ value, extra, label }: { value: string; extra?: string; label: string }) {
  return (
    <View>
      <Txt variant="number" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 22, lineHeight: 27 }}>
        {value}
        {extra ? (
          <Txt variant="small" maxFontSizeMultiplier={1.1} style={{ letterSpacing: 0 }}>
            {extra}
          </Txt>
        ) : null}
      </Txt>
      <Txt variant="small" muted>
        {label}
      </Txt>
    </View>
  );
}

const ROWS = ['sets', 'minutes', 'kg', 'records'] as const;

const valueText = (row: (typeof ROWS)[number], n: number, t: Dict) =>
  row === 'minutes' ? monthTime(n, t) : n.toLocaleString(t.common.locale);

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

/** `last`: el nombre del mes anterior. */
export function Comparison({ now, before, last }: { now: MonthTotals; before: MonthTotals; last: string }) {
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
          detail={k.was(last, valueText(row, before[row], t))}
          value={valueText(row, now[row], t)}
          extra={change(row)}
        />
      ))}
    </Card>
  );
}

/** Un ejercicio que subió: con qué se hacía antes, con qué se hizo este mes y cuánto fue. */
export function RiseRow({ rise, picture, first }: { rise: DayRecord; picture: Picture | undefined; first: boolean }) {
  const c = useTheme();
  const t = useT();
  const { lift, now, before } = rise;
  const timed = lift.rule.kind === 'tiempo';
  // Si cambió el peso, lo de antes va sin sus repeticiones: lo que se compara es la carga.
  const was =
    before.weightKg && before.weightKg !== now.weightKg
      ? `${loadText(before.weightKg, lift.unit, t)} ${lift.unit}`
      : summarizeSets([before], lift.unit, t, timed);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openProgress(lift)}
      style={({ pressed }) => ({
        minHeight: 84,
        paddingVertical: space.md,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      <ExercisePicture of={picture} />
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="subheading">{lift.exerciseName}</Txt>
        <Txt variant="small" muted>
          {t.month.from(was)}
          <Txt variant="small" style={{ fontWeight: '600' }}>
            {/* Sin partirse: si no cabe, baja entera. */}
            {summarizeSets([now], lift.unit, t, timed).replace(/ /g, '\u00A0')}
          </Txt>
        </Txt>
      </View>
      <Txt variant="heading" style={{ maxWidth: '36%', fontSize: 19, lineHeight: 24, textAlign: 'right' }}>
        {gain(rise, t)}
      </Txt>
    </Pressable>
  );
}

/** Las series de cada músculo, de más a menos. El que menos tuvo va en gris. */
export function MuscleBars({ muscles, note }: { muscles: MuscleSets[]; note: string }) {
  const c = useTheme();
  const t = useT();
  const top = muscles[0].total;
  const [last, other] = [muscles.at(-1), muscles.at(-2)];
  const quiet = muscles.length > 2 && last!.total < other!.total ? last : null;
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      {muscles.map((m) => (
        <View key={m.muscle} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Txt maxFontSizeMultiplier={1.15} style={{ width: 108, fontWeight: '600' }}>
            {t.labels.muscles[m.muscle]}
          </Txt>
          <View style={{ flex: 1, height: 12, borderRadius: 4, backgroundColor: c.panel }}>
            <View
              style={{
                width: `${Math.max(2, (m.total / top) * 100)}%`,
                height: 12,
                borderRadius: 4,
                backgroundColor: m === quiet ? c.tone('#5C5C5C') : c.accentBright,
              }}
            />
          </View>
          <Txt style={{ minWidth: 34, fontWeight: '600', textAlign: 'right' }}>
            {String(m.total).replace('.', t.common.decimal)}
          </Txt>
        </View>
      ))}
      <Txt variant="small" muted style={{ marginTop: space.xs }}>
        {note}
      </Txt>
    </Card>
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
  const [offer, setOffer] = useState<{ key: string; totals: MonthTotals } | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const key = await getMonthOffer(db, today);
        const at = readMonth(key ?? undefined);
        const data = at && (await loadMonth(db, at.year, at.month, today));
        if (alive) setOffer(key && data ? { key, totals: data.gym.now } : null);
      })();
      return () => {
        alive = false;
      };
    }, [db, today]),
  );
  const at = readMonth(offer?.key);
  if (!offer || !at) return null;
  const { days, records, minutes } = offer.totals;
  return (
    <Notice
      id="mes"
      icon="week"
      title={k.offer(t.common.months[at.month - 1])}
      detail={days ? k.offerSum(days, records) : k.offerWhat}>
      {days ? (
        <View style={{ flexDirection: 'row' }}>
          {[
            [String(days), k.offerDays(days)],
            [String(records), k.offerRecords(records)],
            ...(minutes ? [[shortMonthTime(minutes, t), k.timeLabel]] : []),
          ].map(([value, label]) => (
            <View key={label} style={{ flex: 1 }}>
              <Txt variant="number" style={{ fontSize: 24, lineHeight: 30 }}>
                {value}
              </Txt>
              <Txt variant="small" muted>
                {label}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
      <Pair>
        <Button
          title={k.offerSee}
          onPress={() => router.push({ pathname: '/mes/[mes]', params: { mes: offer.key } })}
        />
        <Button
          kind="secondary"
          title={t.backup.notNow}
          onPress={() => {
            setOffer(null);
            markMonthSeen(db, at.year, at.month);
          }}
        />
      </Pair>
    </Notice>
  );
}
