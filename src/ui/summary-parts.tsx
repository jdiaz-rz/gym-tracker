// Partes del resumen del entreno: los números de arriba, el rango, los récords y la lista de lo que se hizo.
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import type { DayLift, DayRecord, RankNews } from '@/domain/summary';
import { summarizeWithDrops } from '@/domain/drops';
import { loadText, summarizeSets } from '@/domain/logging';
import { formatSeconds } from '@/domain/timed';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';
import { RANK_TONES, useRankColors } from '@/ui/rank-colors';
import { RankEmblem } from '@/ui/rank-emblem';

const openProgress = (lift: DayLift) =>
  router.push({
    pathname: '/ejercicio/[id]',
    params: { id: lift.exerciseId, variante: lift.variantId, pagina: 'progreso' },
  });

/** «1 h 12 min», con los números grandes. */
export function BigTime({ minutes }: { minutes: number }) {
  const t = useT();
  const s = t.summary;
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  const unit = (text: string) => (
    <Txt style={{ fontSize: 24, lineHeight: 62, fontWeight: '500', letterSpacing: 0 }}>{text}</Txt>
  );
  return (
    <Txt variant="hero" style={{ fontSize: 58, lineHeight: 62, letterSpacing: -1.2 }}>
      {h ? (
        <>
          {h}
          {unit(` ${s.h} `)}
        </>
      ) : null}
      {h ? String(m).padStart(2, '0') : m}
      {unit(` ${s.min}`)}
    </Txt>
  );
}

/** «6:10 a 7:22 p. m.»: la mañana o la tarde se dice una sola vez si es la misma. */
export function clockRange(from: string, to: string, t: Dict): string {
  const s = t.summary;
  const part = (iso: string) => {
    const d = new Date(iso);
    const time = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
    return { time, half: d.getHours() < 12 ? s.am : s.pm };
  };
  const [a, b] = [part(from), part(to)];
  return s.range(a.half === b.half ? a.time : `${a.time} ${a.half}`, `${b.time} ${b.half}`);
}

/** El espacio a cada lado de la línea que separa dos números. */
export const FIGURE_GAP = 12;

/** Un número con lo que es debajo; van de a tres en una fila con `gap: FIGURE_GAP`. */
export function Figure({
  value,
  extra,
  label,
  first,
  small,
}: {
  value: string;
  extra?: string;
  label: string;
  first?: boolean;
  /** Para números largos, como los de un mes. */
  small?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={first ? null : { borderLeftWidth: 1, borderLeftColor: c.border, paddingLeft: FIGURE_GAP }}>
      <Txt variant="number" numberOfLines={1} style={{ fontSize: small ? 21 : 24, lineHeight: 28, paddingRight: 1 }}>
        {value}
        {extra ? (
          <Txt variant="small" muted style={{ letterSpacing: 0 }}>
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

function RankBar({ news, height }: { news: RankNews; height: number }) {
  const c = useTheme();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: c.border, overflow: 'hidden' }}>
      <View
        style={{
          width: `${news.next ? Math.max(4, Math.round(news.next.progress * 100)) : 100}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: RANK_TONES[news.rank].base,
        }}
      />
    </View>
  );
}

const leftOf = (news: RankNews, t: Dict) =>
  news.next ? t.ranks.missing(news.next.missing, t.ranks.names[news.next.rank]).replace(/\.$/, '') : t.ranks.top;

/** Subió de rango: es lo más grande del resumen. */
export function RankUpPanel({ news, by }: { news: RankNews; /** Con qué ejercicio. */ by: string }) {
  const ranked = useRankColors();
  const t = useT();
  const color = ranked.text[news.rank];
  return (
    <Card
      style={{
        paddingTop: 26,
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderWidth: 1.5,
        borderColor: color,
      }}>
      <View style={{ alignItems: 'center' }}>
        <RankEmblem rank={news.rank} size={132} />
        <Txt
          accessibilityRole="header"
          variant="number"
          style={{ marginTop: space.lg, fontSize: 28, lineHeight: 33, textAlign: 'center' }}>
          {t.summary.up}
          <Txt variant="number" style={{ fontSize: 28, lineHeight: 33, color }}>
            {t.ranks.names[news.rank]}
          </Txt>
        </Txt>
        <Txt style={{ marginTop: 6, textAlign: 'center' }}>{by}</Txt>
      </View>
      <View style={{ marginTop: 20, marginBottom: space.sm }}>
        <RankBar news={news} height={10} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <RankEmblem rank={news.before} size={26} />
        <Txt variant="small" muted style={{ flex: 1 }}>
          {news.before ? t.summary.wasRank(t.ranks.names[news.before]) : ''}
        </Txt>
        <Txt variant="small" muted style={{ textAlign: 'right' }}>
          {leftOf(news, t)}
        </Txt>
      </View>
    </Card>
  );
}

/** Un rango en un renglón: el que sigue igual, el primero o los demás que subieron. */
export function RankPanel({ news }: { news: RankNews }) {
  const ranked = useRankColors();
  const t = useT();
  const s = t.summary;
  const what = { subio: s.up, primero: s.first, igual: s.still, bajo: s.now }[news.kind];
  return (
    <Card
      style={{ paddingVertical: 18, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <RankEmblem rank={news.rank} size={52} />
      <View style={{ flex: 1 }}>
        <Txt variant="small" muted>
          {t.labels.muscles[news.muscle]}
        </Txt>
        <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
          {what}
          <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24, color: ranked.text[news.rank] }}>
            {t.ranks.names[news.rank]}
          </Txt>
        </Txt>
        <View style={{ marginTop: 10, marginBottom: 6 }}>
          <RankBar news={news} height={8} />
        </View>
        <Txt variant="small" muted>
          {leftOf(news, t)}
        </Txt>
      </View>
    </Card>
  );
}

/** Lo que mejoró un récord: «+5 kg», «+1 rep», «+15 s» o «5 kg menos de ayuda». */
function gain({ lift, now, before }: DayRecord, t: Dict): string {
  const kg = now.weightKg - before.weightKg;
  const w = `${loadText(Math.abs(kg), lift.unit, t)} ${lift.unit}`;
  if (lift.rule.kind === 'ayuda' && kg < -0.05) return t.summary.lessHelp(w);
  if (lift.rule.kind !== 'ayuda' && kg > 0.05) return `+${w}`;
  const more = Math.max(1, now.reps - before.reps);
  return lift.rule.kind === 'tiempo' ? `+${formatSeconds(more)}` : t.summary.moreReps(more);
}

/** `quiet`: sin la copa, para una mejora que no es un récord. */
export function RecordRow({ record, first, quiet }: { record: DayRecord; first: boolean; quiet?: boolean }) {
  const c = useTheme();
  const t = useT();
  const { lift, now, before } = record;
  return (
    <Row first={first} minHeight={78} onPress={() => openProgress(lift)}>
      {quiet ? null : <Icon name="cup" size={32} color={c.warning} />}
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{lift.exerciseName}</Txt>
        <Txt variant="small" muted>
          {t.summary.before(summarizeSets([before], lift.unit, t, lift.rule.kind === 'tiempo'))}
        </Txt>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
          {summarizeSets([now], lift.unit, t, lift.rule.kind === 'tiempo')}
        </Txt>
        <Txt variant="small" style={{ color: quiet ? c.text : c.warning, fontWeight: '600' }}>
          {gain(record, t)}
        </Txt>
      </View>
    </Row>
  );
}

/** Lo que quedó sin hacer: abre el ejercicio para anotarlo. */
export function LeftRow({
  name,
  detail,
  first,
  onPress,
}: {
  name: string;
  detail: string;
  first: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Row first={first} minHeight={58} onPress={onPress}>
      <Txt style={{ flex: 1, fontWeight: '600' }}>{name}</Txt>
      <Txt variant="small" muted>
        {detail}
      </Txt>
      <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
    </Row>
  );
}

function Row({
  first,
  minHeight,
  onPress,
  children,
}: {
  first: boolean;
  minHeight: number;
  onPress: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight,
        paddingVertical: 10,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      {children}
    </Pressable>
  );
}

/** «Todo lo que hiciste», cerrado hasta que se toca. */
export function AllLifts({ lifts }: { lifts: DayLift[] }) {
  const c = useTheme();
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ marginTop: space.lg, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center' }}>
        <Txt style={{ flex: 1, fontWeight: '600' }}>{t.summary.all}</Txt>
        <Icon name={open ? 'up' : 'down'} size={22} />
      </Pressable>
      {open ? (
        <View style={{ paddingBottom: space.sm }}>
          {lifts.map((l) => (
            <View
              key={l.variantId}
              style={{ minHeight: 52, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Txt style={{ flex: 1, color: c.textSoft }}>{l.exerciseName}</Txt>
              <Txt style={{ maxWidth: '55%', fontWeight: '600', textAlign: 'right' }}>
                {summarizeWithDrops(l.sets, l.unit, t, l.rule.kind === 'tiempo')}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
