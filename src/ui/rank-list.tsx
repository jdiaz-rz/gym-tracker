// Debajo de la tarjeta en Progreso: «Todos los músculos», del rango más alto al más bajo, y «Qué significa cada rango».
import Ionicons from '@expo/vector-icons/Ionicons';
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { rankSource } from '@/domain/rank-lifts';
import { BEATS, type MuscleRank, RANKS, beatsOf } from '@/domain/ranks';
import { useT } from '@/i18n';
import { space, touch, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';
import { RANK_TEXT } from '@/ui/rank-colors';
import { RankEmblem } from '@/ui/rank-emblem';

/** Los que tienen rango propio, con los pequeños que lo comparten. */
const ROWS = MUSCLES.filter((m) => rankSource(m) === m).map((m) => ({
  muscle: m,
  joined: MUSCLES.filter((x) => x !== m && rankSource(x) === m),
}));

type Props = { ranks: Record<Muscle, MuscleRank | null>; onSelect: (muscle: Muscle) => void };

export function RankList({ ranks, onSelect }: Props) {
  const c = useTheme();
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
            style={{
              minHeight: 58,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
            }}>
            <RankEmblem rank={now?.rank ?? null} size={34} />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontWeight: '600' }}>{t.labels.muscles[muscle]}</Txt>
              {joined.length > 0 ? (
                <Txt variant="small" muted>
                  {k.includes(joined.map((m) => t.labels.muscles[m].toLowerCase()))}
                </Txt>
              ) : null}
            </View>
            <Txt style={{ fontWeight: '600', color: now ? RANK_TEXT[now.rank] : c.textMuted }}>
              {now ? k.names[now.rank] : k.none}
            </Txt>
            <Txt variant="small" muted style={{ width: 24, textAlign: 'right' }}>
              {now ? beatsOf(now.score) : ''}
            </Txt>
          </Pressable>
        );
      })}
    </Fold>
  );
}

export function RankGuide({ note }: { note: string }) {
  const c = useTheme();
  const k = useT().ranks;
  return (
    <Fold title={k.guide}>
      <Card style={{ paddingHorizontal: space.lg }}>
        {[...RANKS].reverse().map((rank) => (
          <View
            key={rank}
            style={{
              minHeight: 50,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
            }}>
            <RankEmblem rank={rank} size={28} />
            <Txt style={{ flex: 1, fontWeight: '600', color: RANK_TEXT[rank] }}>{k.names[rank]}</Txt>
            <Txt variant="small" muted>
              {rank === 'hierro' ? k.atStart : k.over(BEATS[RANKS.indexOf(rank)])}
            </Txt>
          </View>
        ))}
        <Txt variant="small" muted style={{ paddingVertical: space.md }}>
          {note}
        </Txt>
      </Card>
    </Fold>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ minHeight: touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt style={{ fontWeight: '700' }}>{title}</Txt>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={c.textMuted} />
      </Pressable>
      {open ? children : null}
    </View>
  );
}
