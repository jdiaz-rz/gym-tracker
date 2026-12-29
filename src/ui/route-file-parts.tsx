// Piezas de traer un recorrido de un archivo: los pasos, la opción de una salida y su entrada en «Corregir salida».
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { getOuting } from '@/db/outings';
import { hasFileRoute, removeFileRoute } from '@/db/route-file';
import type { OutingSportId } from '@/domain/sports';
import { useT } from '@/i18n';
import { IPHONE } from '@/i18n/device';
import { space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { MenuRow, NumberBox } from '@/ui/pieces';
import { Card, Txt } from '@/ui/primitives';
import { FoldRow } from '@/ui/rows';
import { RowsCard } from '@/ui/setting-rows';

export function RouteSteps() {
  const c = useTheme();
  const k = useT().routeFile;
  const steps = [k.steps.share, IPHONE ? k.steps.save : k.steps.direct, k.steps.pick];
  return (
    <RowsCard>
      {steps.map(([title, detail], i) => (
        <View key={title} accessible style={{ paddingVertical: space.lg, flexDirection: 'row', gap: 14 }}>
          <NumberBox n={i + 1} on size={32} />
          <View style={{ flex: 1, gap: 3 }}>
            <Txt variant="subheading">{title}</Txt>
            <Txt variant="small" style={{ color: c.textSoft }}>
              {detail}
            </Txt>
          </View>
        </View>
      ))}
    </RowsCard>
  );
}

/** Si el reloj no guardó el camino. */
export function NoRoute() {
  const c = useTheme();
  const k = useT().routeFile;
  return (
    <RowsCard style={{ marginTop: space.sm }}>
      <FoldRow icon="unknown" title={k.noRoute.title} detail={k.noRoute.detail}>
        <Txt style={{ color: c.textSoft }}>{k.noRoute.text}</Txt>
        <Txt variant="small" muted>
          {k.others}
        </Txt>
      </FoldRow>
    </RowsCard>
  );
}

export function HomeRow({
  title,
  detail,
  fits,
  selected,
  onPress,
}: {
  title: string;
  detail: string;
  /** El archivo es de esa salida. */
  fits?: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  const k = useT().routeFile;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 66,
        paddingVertical: space.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          borderWidth: 2,
          borderColor: selected ? c.text : c.tone('#5A5A5A'),
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {selected ? <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c.accentBright }} /> : null}
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
      {fits ? (
        <View style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 9, backgroundColor: c.accent }}>
          <Txt variant="small" style={{ fontSize: 13, fontWeight: '600', color: c.onAccent }}>
            {k.fits}
          </Txt>
        </View>
      ) : null}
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
