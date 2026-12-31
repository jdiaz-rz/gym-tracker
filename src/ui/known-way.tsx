// Un tramo sin GPS que se puede completar con el camino de otra salida: la pregunta, y cómo cambiar de idea después.
import { useSQLiteContext } from 'expo-sqlite';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { type KnownWayOffer, acceptKnownWay, refuseKnownWay, removeKnownWay } from '@/db/known-ways';
import { dayOfMonth } from '@/domain/logging';
import { distanceText } from '@/domain/outings';
import { useT } from '@/i18n';
import { type Palette, radius, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { syncReminders } from '@/ui/plan-reminders';
import { Button, Txt } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';

export type KnownWay = {
  id: string;
  offer: KnownWayOffer | null;
  /** La distancia de ahora. */
  distanceM: number | null;
  onChanged: () => void;
};

function useAnswer({ onChanged }: KnownWay) {
  const db = useSQLiteContext();
  const [busy, setBusy] = useBusy();
  const run = async (change: (db: ReturnType<typeof useSQLiteContext>) => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await change(db);
      // La distancia también sale en los avisos y los widgets.
      syncReminders(db);
      onChanged();
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/** La pregunta, debajo del dibujo. Solo sale una vez. */
export function KnownWayAsk(props: KnownWay & { offer: KnownWayOffer; colors: Palette }) {
  const { id, offer, distanceM, colors: m } = props;
  const c = useTheme();
  const t = useT();
  const k = t.record.route;
  const { busy, run } = useAnswer(props);
  const box = (label: string, meters: number, dots: string) => (
    <View
      accessible
      style={{ flex: 1, padding: space.md, gap: 3, borderRadius: radius.md, backgroundColor: c.surface }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm }}>
        <Svg width={24} height={4}>
          <Path d="M2 2h22" stroke={dots} strokeWidth={3.4} strokeLinecap="round" strokeDasharray="0.1 7" />
        </Svg>
        <Txt variant="small" muted>
          {label}
        </Txt>
      </View>
      <Txt variant="number" style={{ fontSize: 20, lineHeight: 26 }}>
        {distanceText(meters, t)}
      </Txt>
    </View>
  );
  return (
    <View style={{ padding: 14, gap: 14, borderRadius: 16, backgroundColor: c.panel }}>
      <View accessible style={{ flexDirection: 'row', gap: space.md }}>
        <Icon name="signal" size={26} color={c.warning} mono />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="small" muted>
            {k.lost(Math.round(offer.sec / 60))}
          </Txt>
          <Txt variant="subheading">{k.known.ask(dayOfMonth(offer.date, t))}</Txt>
        </View>
      </View>
      {offer.distanceM !== null && distanceM !== null ? (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {box(k.known.straight, distanceM, m.surface === c.surface ? c.warning : m.warning)}
          {box(k.known.that, offer.distanceM, c.text)}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            tight
            kind="secondary"
            title={k.known.no}
            disabled={busy}
            onPress={() => run((db) => refuseKnownWay(db, id))}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            tight
            title={k.known.yes}
            disabled={busy}
            onPress={() => run((db) => acceptKnownWay(db, id, offer))}
          />
        </View>
      </View>
      <Txt variant="small" muted>
        {k.known.note}
      </Txt>
    </View>
  );
}

/** Junto a lo que se dice del tramo: quitar el camino que se puso, o ponerlo si antes se dijo que no. */
export function KnownWaySwitch(props: KnownWay & { filled: boolean }) {
  const { id, offer, filled } = props;
  const t = useT();
  const k = t.record.route.known;
  const { run } = useAnswer(props);
  if (filled) return <TextButton small title={k.undo} onPress={() => run((db) => removeKnownWay(db, id))} />;
  if (!offer?.refused) return null;
  return (
    <TextButton
      small
      title={k.again(dayOfMonth(offer.date, t))}
      onPress={() => run((db) => acceptKnownWay(db, id, offer))}
    />
  );
}
