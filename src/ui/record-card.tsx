// Avisos en la hoja de un ejercicio: récord nuevo y subida de rango.
import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import { RANKS, type Rank } from '@/domain/ranks';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';
import { RANK_COLORS } from '@/ui/rank-colors';

export function RecordCard({ detail }: { detail: string }) {
  const c = useTheme();
  const t = useT();
  return <Notice icon="trophy" color={c.warning} title={t.session.sheet.newRecord} detail={detail} />;
}

export type RankUp = { muscle: Muscle; rank: Rank };

/** "pecho.oro", como viaja al pasar al otro ejercicio de la biserie. */
export function parseRankUp(text: string | undefined): RankUp | null {
  const [muscle, rank] = (text ?? '').split('.');
  return isMuscle(muscle) && RANKS.some((r) => r === rank) ? { muscle, rank: rank as Rank } : null;
}

export function RankUpCard({ muscle, rank }: RankUp) {
  const t = useT();
  return (
    <Notice
      icon={RANKS.indexOf(rank) >= 4 ? 'diamond' : 'shield'}
      color={RANK_COLORS[rank]}
      title={t.ranks.up}
      detail={t.ranks.upDetail(t.labels.muscles[muscle], t.ranks.names[rank])}
    />
  );
}

type NoticeProps = { icon: 'trophy' | 'diamond' | 'shield'; color: string; title: string; detail: string };

function Notice({ icon, color, title, detail }: NoticeProps) {
  const c = useTheme();
  return (
    <Card
      accessibilityLiveRegion="polite"
      style={{
        marginTop: space.lg,
        padding: space.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderColor: c.accent,
      }}>
      <Ionicons name={icon} size={28} color={color} />
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '800' }}>{title}</Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
    </Card>
  );
}
