// En Hoy: el último día que quedó sin hacer, con lo que se puede hacer con él, y los anteriores.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space } from '@/theme';
import { Notice } from '@/ui/notices';
import { SmallButton, Txt } from '@/ui/primitives';
import { Tile } from '@/ui/rows';

export function MissedDay({
  title,
  onShift,
  onAdd,
  onSkip,
  older,
  onSkipOlder,
}: {
  title: string;
  /** Mover la semana; no hay si ya se anotó algo hoy. */
  onShift?: () => void;
  /** Sumarlo a lo de hoy; no hay si hoy es descanso. */
  onAdd?: () => void;
  onSkip: () => void;
  /** Los otros días sin hacer ("el lunes"), que se saltan juntos. */
  older: string[];
  onSkipOlder: () => void;
}) {
  const t = useT();
  const s = t.today.screen;
  return (
    <Notice id="dia_sin_hacer" icon="urgent" warn title={title} detail={s.missed}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {onShift ? <Tile compact icon="shiftWeek" title={s.shiftWeek} onPress={onShift} /> : null}
        {onAdd ? <Tile compact icon="addToToday" title={s.addToToday} onPress={onAdd} /> : null}
        <Tile compact icon="skip" title={s.skipIt} onPress={onSkip} />
      </View>
      {older.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Txt variant="small" muted style={{ flex: 1 }}>
            {s.alsoMissed(older.join(', '))}
          </Txt>
          <SmallButton title={s.skipThose(older.length)} onPress={onSkipOlder} />
        </View>
      ) : null}
    </Notice>
  );
}
