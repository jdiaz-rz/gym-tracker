// Lo que suma el mes en «Todo»: el tiempo repartido por deporte y los números grandes, con los del mes anterior.
import { Pressable, View } from 'react-native';

import type { AllTotals, SportTotals } from '@/domain/all-sports';
import { roundCalories } from '@/domain/calories';
import { distanceText } from '@/domain/outings';
import type { SportId } from '@/domain/sports';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import type { Tone } from '@/theme/light-tones';
import { sportIcon } from '@/ui/all-sports-parts';
import { Icon } from '@/ui/icon';
import { monthTime } from '@/ui/month-parts';
import { Card, Txt } from '@/ui/primitives';

/** Cada deporte tiene siempre su color, aunque cambie de puesto. */
const TONES: Record<Exclude<SportId, 'gym'>, Tone> = {
  ciclismo: '#F2F2F2',
  running: '#8F8F8F',
  caminata: '#5A5A5A',
};

/** Qué tanto de cada deporte: «18 entrenos, 160.420 kg» o «5 salidas, 27,9 km». */
function amountOf({ sport, count, totals }: SportTotals, t: Dict): string {
  const gym = sport === 'gym';
  const far = gym ? `${totals.kg.toLocaleString(t.common.locale)} kg` : distanceText(totals.meters, t);
  const times = gym ? t.allSports.workouts(count) : t.sports.outings(count);
  return (gym ? totals.kg : totals.meters) ? `${times}, ${far}` : times;
}

export function TimeCard({
  month,
  minutes,
  before,
  sports,
  onSport,
}: {
  month: string;
  minutes: number;
  /** «Noviembre: 12 h», si se puede comparar. */
  before: string | null;
  sports: SportTotals[];
  onSport: (sport: SportId) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.allSports;
  const colorOf = (sport: SportId) => (sport === 'gym' ? c.accentBright : c.tone(TONES[sport]));
  const timed = sports.filter((s) => s.totals.minutes > 0);
  return (
    <Card style={{ marginTop: space.sm, paddingHorizontal: space.lg, paddingTop: 18, paddingBottom: space.xs }}>
      <Txt variant="small" muted>
        {k.timeIn(month)}
      </Txt>
      <Txt variant="number" style={{ fontSize: 40, lineHeight: 46 }}>
        {monthTime(minutes, t)}
      </Txt>
      {before ? (
        <Txt variant="small" muted>
          {before}
        </Txt>
      ) : null}
      {timed.length > 1 ? (
        <View aria-hidden style={{ marginTop: space.lg, marginBottom: space.sm, flexDirection: 'row', gap: 3 }}>
          {timed.map(({ sport, totals }) => (
            <View
              key={sport}
              style={{
                flex: totals.minutes,
                height: 14,
                minWidth: 6,
                borderRadius: 5,
                backgroundColor: colorOf(sport),
              }}
            />
          ))}
        </View>
      ) : null}
      {sports.map((s, i) => (
        <Pressable
          key={s.sport}
          accessibilityRole="button"
          accessibilityHint={k.open(t.sports.names[s.sport])}
          onPress={() => onSport(s.sport)}
          style={({ pressed }) => ({
            minHeight: 68,
            paddingVertical: space.sm,
            borderTopWidth: i ? 1 : 0,
            borderTopColor: c.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            opacity: pressed ? 0.6 : 1,
          })}>
          <Icon name={sportIcon(s.sport)} size={34} />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Txt variant="subheading">{t.sports.names[s.sport]}</Txt>
              {timed.length > 1 && s.totals.minutes ? (
                <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: colorOf(s.sport) }} />
              ) : null}
            </View>
            <Txt variant="small" muted>
              {amountOf(s, t)}
            </Txt>
          </View>
          {s.totals.minutes ? <Txt style={{ fontWeight: '600' }}>{monthTime(s.totals.minutes, t)}</Txt> : null}
        </Pressable>
      ))}
    </Card>
  );
}

type Row = 'days' | 'kcal' | 'kg' | 'meters';

/** El número y su unidad por aparte, que va más pequeña. */
function valueOf(row: Row, totals: AllTotals, t: Dict): [string, string] {
  if (row === 'days') return [String(totals.days), ''];
  // Con un decimal: el total de un mes no necesita más.
  if (row === 'meters') return [distanceText(Math.round(totals.meters / 100) * 100, t).replace(' km', ''), ' km'];
  const n = row === 'kcal' ? roundCalories(totals.kcal) : totals.kg;
  return [n.toLocaleString(t.common.locale), ` ${row}`];
}

/** Los números del mes, de a dos por fila. Lo que está en cero no sale. */
export function TotalTiles({
  now,
  before,
  sports,
}: {
  now: AllTotals;
  /** El mes anterior y su nombre, si se puede comparar. */
  before: { totals: AllTotals; name: string } | null;
  sports: SportId[];
}) {
  const t = useT();
  const k = t.allSports;
  const labels: Record<Row, string> = {
    days: k.daysLabel(now.days),
    kcal: k.kcalLabel,
    kg: k.kgLabel,
    meters: k.joined(sports.flatMap((s) => (s === 'gym' ? [] : [k.moving[s]]))),
  };
  const rows = (['days', 'kcal', 'kg', 'meters'] as const).filter((row) => now[row]);
  return (
    <View
      style={{
        marginTop: space.sm,
        marginHorizontal: -space.md,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: space.sm,
      }}>
      {rows.map((row) => {
        const [value, unit] = valueOf(row, now, t);
        return (
          <Card inset key={row} style={{ flexGrow: 1, flexBasis: '45%', padding: space.lg, paddingBottom: 14 }}>
            <Txt variant="number" numberOfLines={1} style={{ fontSize: 28, lineHeight: 32 }}>
              {value}
              {unit ? (
                <Txt variant="small" style={{ letterSpacing: 0, fontWeight: '600' }}>
                  {unit}
                </Txt>
              ) : null}
            </Txt>
            <Txt variant="small" muted>
              {labels[row]}
            </Txt>
            {before ? (
              <Txt variant="small" muted style={{ marginTop: 6 }}>
                {t.month.was(before.name, valueOf(row, before.totals, t)[0])}
              </Txt>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}
