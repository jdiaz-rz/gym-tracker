// El interruptor del mapa y lo que se dice mientras carga o si falla. Sin proveedor de mapa no muestran nada.
import { View } from 'react-native';

import { useLang, useT } from '@/i18n';
import { MAP } from '@/map/provider';
import type { MapImage } from '@/map/use-map-image';
import { TextButton, Warning } from '@/ui/pieces';
import { Txt } from '@/ui/primitives';
import { SwitchRow } from '@/ui/rows';

/** A quién se le pide el mapa y qué puede saber. */
export function useMapNote(): string {
  const k = useT().image.map;
  const lang = useLang();
  return MAP ? k.detail(MAP.name, MAP.where[lang]) : '';
}

export function MapSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const k = useT().image.map;
  const note = useMapNote();
  return MAP ? <SwitchRow title={k.title} detail={note} value={on} onChange={onChange} /> : null;
}

export function MapTrouble({ state, onRetry }: { state: MapImage['state']; onRetry: () => void }) {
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
    <View>
      <Warning>{k.failed}</Warning>
      <TextButton small title={k.retry} onPress={onRetry} />
    </View>
  );
}
