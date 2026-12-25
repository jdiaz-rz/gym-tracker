// Las zonas del cuerpo, para filtrar una lista: cuerpos pequeños, cada uno con su zona encendida.
import { Pressable, View } from 'react-native';

import { MUSCLES, type Muscle, ZONES, type Zone, zoneOf } from '@/domain/anatomy';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyFigure } from '@/ui/body-mini';
import { Txt } from '@/ui/primitives';

const LIT = new Map<Zone | null, Set<Muscle>>([
  [null, new Set(MUSCLES)],
  ...ZONES.map((z) => [z, new Set(MUSCLES.filter((m) => zoneOf(m) === z))] as const),
]);

export function ZonePicker({
  value,
  noAll,
  onChange,
}: {
  /** `null` son todas; `undefined`, ninguna marcada. */
  value: Zone | null | undefined;
  /** Sin «Todas». */
  noAll?: boolean;
  onChange: (zone: Zone | null) => void;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: space.xs }}>
      {(noAll ? ZONES : [null, ...ZONES]).map((z) => {
        const on = z === value;
        return (
          <Pressable
            key={z ?? 'todas'}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(z)}
            style={({ pressed }) => ({
              flex: 1,
              paddingVertical: 10,
              borderRadius: 14,
              backgroundColor: on ? c.tone('#1C1C1C') : 'transparent',
              alignItems: 'center',
              gap: space.sm,
              opacity: pressed ? 0.7 : 1,
            })}>
            <BodyFigure lit={LIT.get(z)!} back={z === 'espalda'} width={28} tone={on ? 'chosen' : 'plain'} />
            <Txt
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.1}
              style={{
                fontSize: 11.5,
                lineHeight: 16,
                fontWeight: '500',
                color: on ? c.tone('#FFFFFF') : c.textMuted,
              }}>
              {z ? t.labels.zones[z] : t.catalog.list.all}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
