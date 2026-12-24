// Dibujo de un recorrido, sin mapa: el camino con el norte arriba, lo más rápido en rojo, el inicio y el final.
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { type PathPoint, paintPath, projectPath } from '@/domain/outing-path';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';

const HEIGHT = 280;
const PAD = 20;
const SLOW = '#8F8F8F';

export function RouteDrawing({ path }: { path: PathPoint[][] }) {
  const c = useTheme();
  const k = useT().record.route;
  const [width, setWidth] = useState(0);
  const lines = width > 0 ? projectPath(paintPath(path), width, HEIGHT, PAD) : [];
  const begin = lines[0]?.points[0];
  const end = lines.at(-1)?.points.at(-1);
  const hasFast = lines.some((l) => l.fast);
  const text = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={k.label}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: HEIGHT }}>
        {width > 0 ? (
          <Svg width={width} height={HEIGHT}>
            {/* Lo rápido va encima, para que en una pista no lo tape otra vuelta. */}
            {[false, true].flatMap((fast) =>
              lines
                .filter((l) => l.fast === fast)
                .map((l, i) => (
                  <Polyline
                    key={`${fast}${i}`}
                    points={text(l.points)}
                    fill="none"
                    stroke={fast ? c.accentBright : SLOW}
                    strokeWidth={fast ? 5.5 : 3.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )),
            )}
            {end ? <Circle cx={end[0]} cy={end[1]} r={7} fill={c.text} stroke={c.surface} strokeWidth={2} /> : null}
            {begin ? (
              <Circle cx={begin[0]} cy={begin[1]} r={6} fill={c.surface} stroke={c.text} strokeWidth={3} />
            ) : null}
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs }}>
        <Legend text={k.begin} style={{ borderRadius: 6, borderWidth: 2.5, borderColor: c.text }} />
        <Legend text={k.end} style={{ borderRadius: 6, backgroundColor: c.text }} />
        {hasFast ? (
          <Legend text={k.fast} style={{ width: 18, height: 6, borderRadius: 3, backgroundColor: c.accentBright }} />
        ) : null}
      </View>
    </Card>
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
