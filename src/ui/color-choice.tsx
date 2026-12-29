// Elegir un color: los de siempre a un toque, y debajo dos barras para sacar cualquier otro.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { IMAGE_COLORS, mixColor, splitColor } from '@/domain/outing-image';
import { useT } from '@/i18n';
import { space, touch, useTheme } from '@/theme';
import { Button } from '@/ui/primitives';
import { SlideBar } from '@/ui/slide-bar';

const RAINBOW = [0, 1, 2, 3, 4, 5, 6].map((n) => mixColor(n / 6, 0.55));

export function ColorChoice({
  value,
  off,
  onChange,
}: {
  value: string;
  /** Manda otra cosa: ninguno sale elegido. */ off?: boolean;
  onChange: (hex: string) => void;
}) {
  const c = useTheme();
  const k = useT().image.color;
  const shown = off ? null : value;
  const known = IMAGE_COLORS.some((o) => o.hex === value);
  const [open, setOpen] = useState(!known);
  const [bars, setBars] = useState(() => splitColor(value));

  const mix = (next: { tone: number; light: number }) => {
    setBars(next);
    onChange(mixColor(next.tone, next.light));
  };
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {IMAGE_COLORS.map((o) => (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityLabel={k.names[o.id]}
            accessibilityState={{ selected: o.hex === shown }}
            onPress={() => {
              setBars(splitColor(o.hex));
              onChange(o.hex);
            }}
            style={{ width: '20%', height: touch, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                borderWidth: 2,
                borderColor: o.hex === shown ? c.text : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: o.hex,
                  // El que se confunde con la tarjeta lleva borde.
                  borderWidth: o.id === (c.light ? 'white' : 'black') ? 1 : 0,
                  borderColor: c.textFaint,
                }}
              />
            </View>
          </Pressable>
        ))}
      </View>
      {open ? (
        <>
          <SlideBar
            id="tone"
            label={k.tone}
            value={bars.tone}
            colors={RAINBOW}
            // En blanco o negro el tono no se nota: se pasa a una claridad donde sí.
            onChange={(tone) => mix({ tone, light: bars.light > 0.9 || bars.light < 0.15 ? 0.55 : bars.light })}
          />
          <SlideBar
            id="light"
            label={k.light}
            value={bars.light}
            colors={['#000000', mixColor(bars.tone, 0.5), '#FFFFFF']}
            onChange={(light) => mix({ ...bars, light })}
          />
        </>
      ) : (
        <Button kind="secondary" title={k.other} onPress={() => setOpen(true)} />
      )}
    </View>
  );
}
