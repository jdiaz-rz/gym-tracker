// Un tramo sin GPS que se puede completar con el camino de otra salida: la pregunta, y cómo cambiar de idea después.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { type KnownWayOffer, acceptKnownWay, refuseKnownWay, removeKnownWay } from '@/db/known-ways';
import { dayOfMonth } from '@/domain/logging';
import { distanceText } from '@/domain/outings';
import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { syncReminders } from '@/ui/plan-reminders';
import { Card, SmallButton, Txt } from '@/ui/primitives';

type Props = {
  id: string;
  offer: KnownWayOffer | null;
  /** La distancia de ahora. */
  distanceM: number | null;
  onChanged: () => void;
  style?: StyleProp<ViewStyle>;
};

function useAnswer({ onChanged }: Props) {
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);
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

/** La pregunta. Solo sale una vez. */
export function KnownWayCard(props: Props) {
  const { id, offer, distanceM, style } = props;
  const c = useTheme();
  const t = useT();
  const k = t.record.route;
  const { busy, run } = useAnswer(props);
  if (!offer || offer.refused) return null;
  const change =
    offer.distanceM !== null && distanceM !== null
      ? k.known.distance(distanceText(distanceM, t), distanceText(offer.distanceM, t))
      : null;
  return (
    <Card style={[{ padding: space.lg, gap: space.lg }, style]}>
      <View accessible style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="signal" size={28} color={c.warning} mono />
        <View style={{ flex: 1, gap: 4 }}>
          <Txt variant="small" muted>
            {k.lost(Math.round(offer.sec / 60))}
          </Txt>
          <Txt variant="subheading">{k.known.ask(dayOfMonth(offer.date, t))}</Txt>
          <Txt variant="small" style={{ color: c.textSoft }}>
            {change ? `${k.known.note} ${change}` : k.known.note}
          </Txt>
        </View>
      </View>
      <ZoneContext value="panel">
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <SmallButton grow title={k.known.no} disabled={busy} onPress={() => run((db) => refuseKnownWay(db, id))} />
          <SmallButton
            grow
            light
            title={k.known.yes}
            disabled={busy}
            onPress={() => run((db) => acceptKnownWay(db, id, offer))}
          />
        </View>
      </ZoneContext>
    </Card>
  );
}

/** Debajo del dibujo: quitar el camino que se puso, o ponerlo si antes se dijo que no. */
export function KnownWaySwitch(props: Props & { filled: boolean }) {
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
