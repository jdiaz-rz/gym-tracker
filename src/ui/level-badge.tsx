// La insignia del nivel, con su número: gris al empezar, roja con el primer título y con más piezas en cada uno.
// La línea de adentro se enciende una parte con cada nivel; al llenarse cambia de título.
import { View } from 'react-native';
import Svg, { G, Path, Text } from 'react-native-svg';

import { FRAME_EVERY, frameOf } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { drawnType } from '@/ui/image-brand';
import { BADGES } from '@/ui/level-shapes';

/** Qué tan apagada se ve la que todavía no se gana. El número queda igual. */
const DIM = 0.58;
const LINE_WIDTH = 1.7;

export const badgeBox = (level: number) => BADGES[frameOf(level)].box;

/** Solo el dibujo, para meterlo en otro. */
export function BadgeDrawing({ level, dim }: { level: number; dim?: boolean }) {
  const text = String(level);
  const frame = frameOf(level);
  const { faces, line, length } = BADGES[frame];
  const lit = Math.min(1, level / FRAME_EVERY - frame);
  // El primer borde es más grande por dentro.
  const letter = text.length > 2 ? 22 : text.length === 1 ? 38 : frame < 2 ? 33 : 29;
  const base = 45.9 + letter * 0.3585;
  const number = {
    x: 50,
    fontSize: letter,
    textAnchor: 'middle',
    letterSpacing: -0.03 * letter,
    ...drawnType(800, 118),
  } as const;
  return (
    <>
      <G opacity={dim ? DIM : 1}>
        {faces.map(([color, d], i) => (
          // El borde del mismo color tapa la raya que queda entre dos caras.
          <Path key={i} d={d} fill={color} stroke={color} strokeWidth={0.35} strokeLinejoin="round" />
        ))}
        <Path
          d={line}
          fill="none"
          stroke={frame ? '#4a1414' : '#33353a'}
          strokeWidth={LINE_WIDTH}
          strokeLinejoin="round"
        />
        {lit > 0 ? (
          <Path
            d={line}
            fill="none"
            stroke={frame ? '#ff6a58' : '#c9cdd3'}
            strokeWidth={LINE_WIDTH}
            strokeLinejoin="round"
            strokeDasharray={[length * lit, length * 2]}
          />
        ) : null}
      </G>
      <Text {...number} y={base + 1.8} fill="#000000">
        {text}
      </Text>
      <Text {...number} y={base} fill="#FFFFFF">
        {text}
      </Text>
    </>
  );
}

export function LevelBadge({
  level,
  size,
  maxWidth = Infinity,
  dim,
}: {
  level: number;
  /** El alto. */
  size: number;
  /** Las que tienen alas son más anchas que altas: se achican para caber aquí. */
  maxWidth?: number;
  /** Todavía no se gana. */
  dim?: boolean;
}) {
  const t = useT();
  const [x, y, w, h] = badgeBox(level);
  const unit = Math.min(size / h, maxWidth / w);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={t.level.name(level)}>
      <Svg width={w * unit} height={h * unit} viewBox={`${x} ${y} ${w} ${h}`}>
        <BadgeDrawing level={level} dim={dim} />
      </Svg>
    </View>
  );
}
