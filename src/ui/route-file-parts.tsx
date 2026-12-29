// Piezas de traer un recorrido de un archivo: los pasos, la opción de una salida y su entrada en «Corregir salida».
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Platform, Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { getOuting } from '@/db/outings';
import { hasFileRoute, removeFileRoute } from '@/db/route-file';
import type { OutingSportId } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { MenuRow, NumberBox } from '@/ui/pieces';
import { Card, CheckMark, Txt } from '@/ui/primitives';

export function RouteSteps() {
  const k = useT().routeFile;
  const steps = [k.steps.share, Platform.OS === 'ios' ? k.steps.save : k.steps.direct, k.steps.pick];
  return (
    <>
      <Card style={{ padding: space.lg, gap: space.lg }}>
        <Txt variant="subheading">{k.how}</Txt>
        {steps.map((text, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: space.md }}>
            <NumberBox n={i + 1} on={false} />
            <Txt style={{ flex: 1 }}>{text}</Txt>
          </View>
        ))}
      </Card>
      <Txt variant="small" muted style={{ marginTop: space.md, marginHorizontal: space.md }}>
        {k.noRoute}
      </Txt>
      <Txt variant="small" muted style={{ marginTop: space.sm, marginHorizontal: space.md }}>
        {k.others}
      </Txt>
    </>
  );
}

export function HomeRow({
  title,
  detail,
  first,
  selected,
  onPress,
}: {
  title: string;
  detail: string;
  first?: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 66,
        paddingVertical: space.sm,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
      <CheckMark on={selected} />
    </Pressable>
  );
}

/** En la hoja de una salida: agregarle el mapa, o quitar el que vino de un archivo. Sin `id`, traer una nueva. */
export function RouteFileRow({
  id,
  sport,
  style,
}: {
  id?: string;
  sport: OutingSportId;
  style?: StyleProp<ViewStyle>;
}) {
  const db = useSQLiteContext();
  const k = useT().routeFile;
  const [state, setState] = useState<'sin' | 'archivo' | 'propio' | null>(id ? null : 'sin');
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    Promise.all([getOuting(db, id), hasFileRoute(db, id)]).then(
      ([o, fromFile]) => alive && setState(fromFile ? 'archivo' : o?.hasPath ? 'propio' : 'sin'),
    );
    return () => {
      alive = false;
    };
  }, [db, id]);
  // El que grabó la app no se quita suelto: se borraría sin poder traerlo de vuelta.
  if (!state || state === 'propio') return null;
  if (asking && id) {
    return (
      <View style={style}>
        <Confirm
          loose
          text={k.removeAsk}
          keeps={k.removeKeeps}
          yes={k.removeYes}
          onYes={async () => {
            await removeFileRoute(db, id);
            setAsking(false);
            setState('sin');
          }}
          onNo={() => setAsking(false)}
        />
      </View>
    );
  }
  return (
    <Card style={[{ paddingHorizontal: space.lg }, style]}>
      {state === 'archivo' ? (
        <MenuRow first icon="map" end="trash" title={k.remove} onPress={() => setAsking(true)} />
      ) : (
        <MenuRow
          first
          icon="map"
          title={id ? k.add.title : k.fromFile.title}
          detail={id ? k.add.detail : k.fromFile.detail}
          onPress={() => router.replace({ pathname: '/ruta', params: id ? { salida: id } : { deporte: sport } })}
        />
      )}
    </Card>
  );
}
