// En Hoy: el último día que quedó sin hacer, con lo que se puede hacer con él, y los anteriores.
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { SmallButton, Txt } from '@/ui/primitives';

export function MissedDay({
  title,
  onShift,
  onAdd,
  onSkip,
  older,
  onSkipOlder,
}: {
  title: string;
  /** Correr la semana; no hay si ya se anotó algo hoy. */
  onShift?: () => void;
  /** Sumarlo a lo de hoy; no hay si hoy es descanso. */
  onAdd?: () => void;
  onSkip: () => void;
  /** Los otros días sin hacer ("el lunes"), que se saltan juntos. */
  older: string[];
  onSkipOlder: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const s = t.today.screen;
  return (
    <View style={{ marginTop: 28 }}>
      <Txt accessibilityRole="header" variant="subheading">
        {title}
      </Txt>
      <Txt style={{ color: c.warning, marginTop: 2 }}>{s.missed}</Txt>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
        {onShift ? <Tile icon="shiftWeek" title={s.shiftWeek} onPress={onShift} /> : null}
        {onAdd ? <Tile icon="addToToday" title={s.addToToday} onPress={onAdd} /> : null}
        <Tile icon="skip" title={s.skipIt} onPress={onSkip} />
      </View>
      {older.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md }}>
          <Txt variant="small" muted style={{ flex: 1 }}>
            {s.alsoMissed(older.join(', '))}
          </Txt>
          <SmallButton title={s.skipThose(older.length)} onPress={onSkipOlder} />
        </View>
      ) : null}
    </View>
  );
}

function Tile({ icon, title, onPress }: { icon: IconName; title: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 104,
        padding: 14,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: radius.md,
        justifyContent: 'space-between',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Icon name={icon} size={28} />
      <Txt variant="small" style={{ fontWeight: '500', lineHeight: 18 }}>
        {title}
      </Txt>
    </Pressable>
  );
}
