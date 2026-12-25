// Debajo de la tarjeta en Progreso: «Todos los músculos», de más a menos, y «Qué significa cada rango».
import { Pressable, View } from 'react-native';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { type Work, levelOf, type WorkLevel } from '@/domain/muscle-work';
import { rankSource } from '@/domain/rank-lifts';
import { BEATS, type MuscleRank, RANKS, beatsOf } from '@/domain/ranks';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';
import { useRankColors } from '@/ui/rank-colors';
import { RankEmblem } from '@/ui/rank-emblem';
import { Fold } from '@/ui/rows';

/** Los que tienen rango propio, con los pequeños que lo comparten. */
const ROWS = MUSCLES.filter((m) => rankSource(m) === m).map((m) => ({
  muscle: m,
  joined: MUSCLES.filter((x) => x !== m && rankSource(x) === m),
}));

type Props = { ranks: Record<Muscle, MuscleRank | null>; onSelect: (muscle: Muscle) => void };

export function RankList({ ranks, onSelect }: Props) {
  const c = useTheme();
  const ranked = useRankColors();
  const t = useT();
  const k = t.ranks;
  const rows = [...ROWS].sort((a, b) => (ranks[b.muscle]?.score ?? -1) - (ranks[a.muscle]?.score ?? -1));
  return (
    <Fold title={k.all}>
      {rows.map(({ muscle, joined }) => {
        const now = ranks[muscle];
        return (
          <Pressable
            key={muscle}
            accessibilityRole="button"
            onPress={() => onSelect(muscle)}
            style={({ pressed }) => ({
              minHeight: 54,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              opacity: pressed ? 0.6 : 1,
            })}>
            <RankEmblem rank={now?.rank ?? null} size={32} />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontWeight: '600' }}>{t.labels.muscles[muscle]}</Txt>
              {joined.length > 0 ? (
                <Txt variant="small" muted>
                  {k.includes(joined.map((m) => t.labels.muscles[m].toLowerCase()))}
                </Txt>
              ) : null}
            </View>
            <Txt style={{ fontWeight: '500', color: now ? ranked.text[now.rank] : c.textMuted }}>
              {now ? k.names[now.rank] : k.none}
            </Txt>
            <Txt variant="small" muted style={{ width: 22, textAlign: 'right' }}>
              {now ? beatsOf(now.score) : ''}
            </Txt>
          </Pressable>
        );
      })}
    </Fold>
  );
}

/** Los mismos músculos en «Esta semana», con sus series. */
export function WorkList({ work, onSelect }: { work: Record<Muscle, Work>; onSelect: (muscle: Muscle) => void }) {
  const t = useT();
  const total = (m: Muscle) => work[m].direct + work[m].support / 2;
  return (
    <Fold title={t.ranks.all}>
      {[...MUSCLES]
        .sort((a, b) => total(b) - total(a))
        .map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            onPress={() => onSelect(m)}
            style={({ pressed }) => ({
              minHeight: 50,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              opacity: pressed ? 0.6 : 1,
            })}>
            <WorkSquare level={levelOf(work[m])} />
            <Txt style={{ flex: 1, fontWeight: '600' }}>{t.labels.muscles[m]}</Txt>
            <Txt variant="small" muted>
              {t.body3d.sets(work[m].direct, work[m].support)}
            </Txt>
          </Pressable>
        ))}
    </Fold>
  );
}

/** El cuadrito con el color de las series de la semana. */
export function WorkSquare({ level }: { level: WorkLevel }) {
  const c = useTheme();
  const ranked = useRankColors();
  return (
    <View
      style={{
        width: 14,
        height: 14,
        borderRadius: 4,
        backgroundColor: (level === 0 ? ranked.none : ranked.work[level]).base,
        borderWidth: level === 0 ? 1 : 0,
        borderColor: c.tone('#5A5A5A'),
      }}
    />
  );
}

export function RankGuide({ note }: { note: string }) {
  const ranked = useRankColors();
  const k = useT().ranks;
  return (
    <Fold last title={k.guide}>
      {[...RANKS].reverse().map((rank) => (
        <View key={rank} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <RankEmblem rank={rank} size={28} />
          <Txt style={{ flex: 1, fontWeight: '600', color: ranked.text[rank] }}>{k.names[rank]}</Txt>
          <Txt variant="small" muted>
            {rank === 'hierro' ? k.atStart : k.over(BEATS[RANKS.indexOf(rank)])}
          </Txt>
        </View>
      ))}
      <Txt variant="small" muted style={{ marginTop: space.sm, marginBottom: space.sm }}>
        {k.recent}
      </Txt>
      <Txt variant="small" muted>
        {note}
      </Txt>
    </Fold>
  );
}
