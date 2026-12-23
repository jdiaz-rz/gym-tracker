// Icono del diseño. Va siempre junto a un texto o dentro de un botón con nombre: por eso no se lee en voz alta.
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';
import { ICON_SHAPES } from '@/ui/icon-shapes';

/** Los pocos que usa la app y no están en el tablero, con el mismo trazo. */
const EXTRA = {
  up: [['path', { d: 'M6 14.5l6-6 6 6' }]],
  close: [['path', { d: 'M6.7 6.7l10.6 10.6M17.3 6.7L6.7 17.3' }]],
  expand: [['path', { d: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' }]],
  trophy: [
    ['path', { d: 'M7 3.5h10v6a5 5 0 0 1-10 0z', fill: 'currentColor', fillOpacity: 0.25 }],
    [
      'path',
      { d: 'M7 5.5H3.8v1.2A3.8 3.8 0 0 0 7.4 10.5M17 5.5h3.2v1.2a3.8 3.8 0 0 1-3.6 3.8M12 14.5v3.5M8 20.5h8M9.5 18h5' },
    ],
  ],
} as const;
const SHAPES = { ...ICON_SHAPES, ...EXTRA };

export type IconName = keyof typeof SHAPES;

const TAGS = { rect: Rect, path: Path, circle: Circle } as const;
/** Los rojos del tablero: en un icono de un solo color se cambian por el del trazo, más tenue. */
const REDS = new Set(['#b32424', '#6e1212', '#761414', '#7d1717']);

export function Icon({
  name,
  size = 24,
  color,
  mono = false,
  accessibilityLabel,
}: {
  name: IconName;
  size?: number;
  color?: string;
  /** Sin rojo: para fondos rojos y para lo que no está activo. */
  mono?: boolean;
  /** Solo cuando el icono dice algo que no está escrito al lado. */
  accessibilityLabel?: string;
}) {
  const c = useTheme();
  const ink = color ?? c.text;
  return (
    <View
      aria-hidden={!accessibilityLabel}
      accessible={!!accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={1.5}>
        {SHAPES[name].map(([tag, props], i) => {
          const Tag = TAGS[tag as keyof typeof TAGS];
          return <Tag key={i} {...paint(props, ink, mono)} />;
        })}
      </Svg>
    </View>
  );
}

function paint(props: Record<string, string | number>, ink: string, mono: boolean) {
  const out: Record<string, string | number> = { ...props };
  for (const key of ['fill', 'stroke'] as const) {
    const value = out[key];
    if (value === 'currentColor') out[key] = ink;
    else if (mono && REDS.has(String(value))) {
      out[key] = ink;
      if (key === 'fill') out.fillOpacity = 0.4;
    }
  }
  return out;
}
