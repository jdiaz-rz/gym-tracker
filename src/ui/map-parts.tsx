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
export function useMapNote(): string {
  const k = useT().image.map;
  const lang = useLang();
  return MAP ? k.detail(MAP.name, MAP.where[lang]) : '';
}

export function MapSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const k = useT().image.map;
  const note = useMapNote();
  return MAP ? <SettingRow icon="map" title={k.title} detail={note} on={on} onPress={() => onChange(!on)} /> : null;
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
