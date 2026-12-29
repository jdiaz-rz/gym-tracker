// «Tus ejercicios», al final de Progreso: cuánto cambió cada uno en las últimas 6 semanas. Los números de arriba y las
// zonas filtran la lista; tocarlos otra vez los quita. El récord se ve al abrir el ejercicio.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { Stuck } from '@/db/plateau';
import type { ExerciseRecord } from '@/db/progress';
import { type Zone, zoneOf } from '@/domain/anatomy';
import { loadText } from '@/domain/logging';
import { type Trend, trendOf } from '@/domain/records';
import { formatClock } from '@/domain/rest';
import { formatSeconds } from '@/domain/timed';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyPair } from '@/ui/body-mini';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';
import { TrendLine } from '@/ui/trend-line';
import { ZonePicker } from '@/ui/zone-picker';

type Item = {
  record: ExerciseRecord;
  trend: Trend | null;
  /** Semanas sin mejorar, si está estancado. */
  stuck?: number;
};

/** Sin filtrar se ven los que más cambiaron y los estancados; el resto, al pedirlo. */
const FIRST = 5;

const WAYS = [1, 0, -1] as const;

/** Primero los que mejoraron, y al final los que no se pueden comparar. */
const byChange = (a: Item, b: Item) =>
  (b.trend?.way ?? -2) - (a.trend?.way ?? -2) ||
  Math.abs(b.trend?.by ?? 0) - Math.abs(a.trend?.by ?? 0) ||
  b.record.lastDate.localeCompare(a.record.lastDate);

export function YourExercises({ records, stuck, today }: { records: ExerciseRecord[]; stuck: Stuck[]; today: string }) {
  const t = useT();
  const k = t.progress.yours;
  const [zone, setZone] = useState<Zone | null>(null);
  const [way, setWay] = useState<Trend['way'] | null>(null);
  const [all, setAll] = useState(false);
  if (!records.length) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <BodyPair lit={new Set()} width={26} />
        <Txt muted style={{ flex: 1 }}>
          {k.none}
        </Txt>
      </View>
    );
  }
  const inZone = records
    .filter((r) => zone === null || zoneOf(r.exercise.primaryMuscle) === zone)
    .map((record) => ({
      record,
      trend: trendOf(record.days, today, record.assisted),
      stuck: stuck.find((s) => s.variantId === record.variant.id)?.weeks,
    }))
    .sort(byChange);
  const found = inZone.filter((i) => way === null || i.trend?.way === way);
  const shown = all || zone !== null || way !== null ? found : found.filter((i, n) => n < FIRST || i.stuck);
  return (
    <>
      <Txt variant="small" muted style={{ marginTop: -space.sm, marginBottom: 14 }}>
        {k.note}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm, marginHorizontal: -space.md }}>
        {WAYS.map((v) => (
          <Count
            key={v}
            n={inZone.filter((i) => i.trend?.way === v).length}
            label={v > 0 ? k.up : v < 0 ? k.down : k.same}
            on={way === v}
            onPress={() => setWay(way === v ? null : v)}
          />
        ))}
      </View>
      <View style={{ marginTop: 14, marginHorizontal: space.xs - space.xl }}>
        <ZonePicker noAll value={zone} onChange={(z) => setZone(z === zone ? null : z)} />
      </View>
      {shown.map((i) => (
        <Row key={i.record.exercise.id} {...i} />
      ))}
      {shown.length < found.length ? <SeeAll title={k.seeAll(found.length)} onPress={() => setAll(true)} /> : null}
      {shown.length ? null : (
        <Txt muted style={{ marginTop: 18 }}>
          {k.empty}
        </Txt>
      )}
    </>
  );
}

function SeeAll({ title, onPress }: { title: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: c.line,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt style={{ flex: 1, fontWeight: '600' }}>{title}</Txt>
      <Icon name="down" size={22} />
    </Pressable>
  );
}

function Count({
  n,
  label,
  on,
  onPress,
}: {
  n: number;
  label: (n: number) => string;
  on: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  const color = on ? c.background : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        paddingVertical: space.md,
        paddingHorizontal: 14,
        borderRadius: 18,
        backgroundColor: on ? c.text : c.surface,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Txt variant="heading" style={{ fontSize: 30, lineHeight: 34, color }}>
        {n}
      </Txt>
      <Txt
        variant="small"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.05}
        style={{ fontWeight: '500', color }}>
        {label(n)}
      </Txt>
    </Pressable>
  );
}

function Row({ record: r, trend, stuck }: Item) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.yours;
  const amount = (n: number) =>
    r.loaded
      ? `${loadText(n, r.variant.unit, t)} ${r.variant.unit}`
      : r.timed
        ? formatSeconds(n)
        : t.progress.screen.reps(n);
  const change = !trend
    ? k.noChange
    : trend.way === 0
      ? k.equal
      : `${trend.by > 0 ? '+' : '−'}${amount(Math.abs(trend.by))}`;
  // «Paralelas (peso corporal / lastre)» no cabe en la lista.
  const short = r.variant.name.replace(/\s*\(.*\)$/, '');
  const variantText = r.assisted
    ? k.lessIsBetter(r.variant.name)
    : r.added && r.loaded && short !== r.variant.name
      ? k.withAdded(short)
      : r.variant.name;
  const others = r.otherVariants > 0 ? t.progress.screen.otherVariants(r.otherVariants) : '';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/ejercicio/[id]',
          params: { id: r.exercise.id, variante: r.variant.id, pagina: 'progreso' },
        })
      }
      style={({ pressed }) => ({
        minHeight: 78,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: space.md,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{r.exercise.name}</Txt>
        <Txt variant="small" muted>
          {variantText}
          {others}
        </Txt>
        {stuck ? (
          <Txt variant="small" style={{ fontWeight: '500', color: c.warning }}>
            {t.plateau.mark(stuck)}
          </Txt>
        ) : null}
      </View>
      <TrendLine values={trend?.values ?? [0]} way={trend?.way ?? null} />
      <View style={{ minWidth: 74, alignItems: 'flex-end' }}>
        <Txt variant="heading" style={{ fontSize: 17, letterSpacing: 0 }}>
          {r.timed && !r.loaded
            ? formatClock(r.days[r.days.length - 1].value)
            : amount(r.days[r.days.length - 1].value)}
        </Txt>
        <Txt
          variant="small"
          style={{
            fontWeight: '500',
            color: trend?.way === 1 ? c.text : trend?.way === 0 ? c.warning : c.textMuted,
          }}>
          {change}
        </Txt>
      </View>
    </Pressable>
  );
}
