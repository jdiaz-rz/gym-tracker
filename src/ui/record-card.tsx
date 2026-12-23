// Avisos en la hoja de un ejercicio: récord nuevo y subida de rango.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import { RANKS, type Rank } from '@/domain/ranks';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';
import { RankEmblem } from '@/ui/rank-emblem';
import { Icon } from '@/ui/icon';

/** Qué mejoró, cuánto es ahora y cuánto era. */
export type RecordNote = { what: string; now: string; before: string };

export function RecordCard({ note }: { note: RecordNote }) {
  const c = useTheme();
  const t = useT();
  const k = t.session.sheet;
  // Los textos largos («Tu peso y 10 kg × 8») van debajo: a la derecha no caben.
  const short = note.now.length <= 9 && note.before.length <= 9;
  const values = (
    <View style={{ alignItems: short ? 'flex-end' : 'flex-start' }}>
      <Txt variant="number" style={short ? { fontSize: 24, lineHeight: 28 } : { fontSize: 19, lineHeight: 24 }}>
        {note.now}
      </Txt>
      <Txt variant="small" muted>
        {k.recordBefore(note.before)}
      </Txt>
    </View>
  );
  return (
    <Notice
      amber
      icon={<Icon name="cup" size={40} color={c.warning} />}
      title={k.newRecord}
      detail={note.what}
      side={short ? values : undefined}
      below={short ? undefined : values}
    />
  );
}

/** Como viaja al pasar al otro ejercicio de la biserie. */
export function parseRecord(text: string | undefined): RecordNote | null {
  try {
    const n = JSON.parse(text ?? '') as Partial<RecordNote>;
    return n.what && n.now && n.before ? { what: n.what, now: n.now, before: n.before } : null;
  } catch {
    return null;
  }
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
      icon={<RankEmblem rank={rank} size={48} />}
      title={t.ranks.up}
      detail={t.ranks.upDetail(t.labels.muscles[muscle], t.ranks.names[rank])}
    />
  );
}

type NoticeProps = {
  icon: ReactNode;
  title: string;
  detail: string;
  /** Con el borde ámbar. */
  amber?: boolean;
  side?: ReactNode;
  below?: ReactNode;
};

function Notice({ icon, title, detail, amber, side, below }: NoticeProps) {
  const c = useTheme();
  return (
    <Card
      accessibilityLiveRegion="polite"
      style={{
        marginTop: space.lg,
        paddingVertical: 14,
        paddingHorizontal: space.lg,
        borderWidth: amber ? 1.5 : 0,
        borderColor: c.warning,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
      }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
        {below}
      </View>
      {side}
    </Card>
  );
}
