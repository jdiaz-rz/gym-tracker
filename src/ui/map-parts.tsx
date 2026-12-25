// El interruptor del mapa y lo que se dice mientras carga o si falla. Sin proveedor de mapa no muestran nada.
import { View } from 'react-native';

import { useLang, useT } from '@/i18n';
import { MAP } from '@/map/provider';
import type { MapImage } from '@/map/use-map-image';
import { radius, space, useTheme } from '@/theme';
import { Warning } from '@/ui/pieces';
import { SmallButton, Txt } from '@/ui/primitives';
import { SettingRow } from '@/ui/setting-rows';

/** A quién se le pide el mapa y qué puede saber. */
export function useMapNote(live = false): string {
  const k = useT().image.map;
  const lang = useLang();
  return MAP ? (live ? k.detailLive : k.detail)(MAP.name, MAP.where[lang]) : '';
}

export function MapSwitch({
  on,
  big,
  onChange,
}: {
  on: boolean;
  /** Debajo del mapa en grande: una vez prendido no repite la nota, para dejarle espacio. */
  big?: 'saved' | 'live';
  onChange: (on: boolean) => void;
}) {
  const k = useT().image.map;
  const note = useMapNote(big === 'live');
  return MAP ? (
    <SettingRow
      icon="map"
      title={big ? k.streets : k.title}
      detail={big && on ? undefined : note}
      on={on}
      onPress={() => onChange(!on)}
    />
  ) : null;
}

export function MapTrouble({ state, onRetry }: { state: MapImage['state']; onRetry: () => void }) {
  const c = useTheme();
  const k = useT().image.map;
  if (state === 'loading') {
    return (
      <Txt variant="small" muted>
        {k.loading}
      </Txt>
    );
  }
  if (state !== 'failed') return null;
  return (
    <View
      style={{
        alignSelf: 'stretch',
        padding: space.md,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: c.warning,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}>
      <Warning style={{ flex: 1, alignItems: 'center' }}>{k.failed}</Warning>
      <View style={{ width: 104 }}>
        <SmallButton title={k.retry} onPress={onRetry} />
      </View>
    </View>
  );
}

/** Qué es cada marca del recorrido. */
export function RouteLegend({ fast }: { fast: boolean }) {
  const c = useTheme();
  const k = useT().record.route;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs }}>
      <Legend text={k.begin} style={{ borderRadius: 6, borderWidth: 2.5, borderColor: c.text }} />
      <Legend text={k.end} style={{ borderRadius: 6, backgroundColor: c.text }} />
      {fast ? (
        <Legend text={k.fast} style={{ width: 18, height: 6, borderRadius: 3, backgroundColor: c.tone('#E03131') }} />
      ) : null}
    </View>
  );
}

function Legend({ text, style }: { text: string; style: object }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={[{ width: 12, height: 12 }, style]} />
      <Txt variant="small" muted>
        {text}
      </Txt>
    </View>
  );
}
