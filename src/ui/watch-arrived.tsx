// Lo último que llegó del reloj, cada uno con sus números en columnas, y lo que llegó y no se usa.
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import type { Arrived } from '@/db/watch-outings';
import { capitalize, localDate, shortDate } from '@/domain/logging';
import { distanceText } from '@/domain/outings';
import type { UnusedWorkout } from '@/domain/watch';
import { addDays, relativeDay } from '@/domain/week';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space } from '@/theme';
import { sportIcon } from '@/ui/all-sports-parts';
import { Icon } from '@/ui/icon';
import { monthTime } from '@/ui/month-parts';
import { openOuting } from '@/ui/outing-list';
import { Txt } from '@/ui/primitives';
import { FoldRow } from '@/ui/rows';
import { RowsCard } from '@/ui/setting-rows';
import { useToday } from '@/ui/use-today';

import type { WatchPermission } from '../../modules/watch';

/** «hoy», «el jueves» o, si fue hace más de una semana, «mié, 16 de dic». */
const dayText = (date: string, today: string, t: Dict) =>
  date > addDays(today, -7) ? relativeDay(date, today, t) : shortDate(date, t);

export function ArrivedRow({ workout: w, given }: { workout: Arrived; given: WatchPermission[] }) {
  const t = useT();
  const k = t.watch.facts;
  const today = useToday();
  const gym = w.kind === 'gym';
  const lacks = (p: WatchPermission) => (given.includes(p) ? null : k.missing);
  const n = (value: number | null, unit = '') =>
    value === null ? null : `${value.toLocaleString(t.common.locale)}${unit}`;
  const facts = [
    { label: k.pulse, text: n(w.avgBpm) ?? lacks('pulso') },
    { label: k.calories, text: n(w.kcal, ' kcal') ?? lacks('calorias') },
    { label: k.lasted, text: monthTime(Math.round((w.endedAt - w.startedAt) / 60_000), t) },
    {
      label: k.distance,
      text: w.distanceM === null ? (gym ? null : lacks('distancia')) : distanceText(w.distanceM, t),
    },
    { label: k.steps, text: n(w.steps) ?? (gym || w.kind === 'ciclismo' ? null : lacks('pasos')) },
    { label: k.route, text: w.hasRoute && !gym ? k.withMap : null },
  ].filter((f) => f.text !== null);
  const rows = [facts.slice(0, 3), facts.slice(3)].filter((row) => row.length);
  const outing = w.outing;
  const open =
    gym && w.trained
      ? () => router.push({ pathname: '/historial/[fecha]', params: { fecha: w.date } })
      : outing
        ? () => openOuting(outing)
        : undefined;
  return (
    <Pressable
      accessibilityRole={open ? 'button' : undefined}
      disabled={!open}
      onPress={open}
      style={({ pressed }) => ({ paddingVertical: 14, flexDirection: 'row', gap: 14, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={sportIcon(w.kind)} size={36} />
      <View style={{ flex: 1, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
          <Txt variant="subheading" style={{ flex: 1 }}>
            {(gym && w.dayName) || t.sports.names[w.kind]}
          </Txt>
          <Txt variant="small" muted>
            {dayText(w.date, today, t)}
          </Txt>
        </View>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: space.sm }}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={{ flex: 1 }}>
                {row[i] ? (
                  <>
                    <Txt numberOfLines={1} adjustsFontSizeToFit style={{ fontWeight: '600' }}>
                      {row[i].text}
                    </Txt>
                    <Txt variant="small" muted style={{ fontSize: 13 }}>
                      {row[i].label}
                    </Txt>
                  </>
                ) : null}
              </View>
            ))}
          </View>
        ))}
      </View>
    </Pressable>
  );
}

/** Se dice en vez de callarlo: cuántos llegaron y por qué no se usan. */
export function UnusedRow({ unused }: { unused: UnusedWorkout[] }) {
  const t = useT();
  const k = t.watch.unused;
  const today = useToday();
  const lines = unused.map((w) => ({
    id: w.id,
    why: k[w.why],
    text: k.when(w.kind ? t.sports.names[w.kind] : k.name(w.type), dayText(localDate(new Date(w.startedAt)), today, t)),
  }));
  return (
    <RowsCard>
      <FoldRow icon="unknown" title={k.title(unused.length)} detail={capitalize(lines[0].text)}>
        {lines.map((line) => (
          <View key={line.id}>
            {lines.length > 1 ? <Txt style={{ fontWeight: '600' }}>{line.text}</Txt> : null}
            <Txt variant="small" muted>
              {line.why}
            </Txt>
          </View>
        ))}
      </FoldRow>
    </RowsCard>
  );
}
