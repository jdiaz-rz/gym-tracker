// El escudo facetado de la app: en rojo es algo ganado y en gris algo que falta. Al subir de título le crecen piezas.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

/** Las ocho caras, de arriba abajo y de izquierda a derecha. */
const FACES = [
  'M50 4L14 22L22.5 28L50 14.5Z',
  'M50 4L86 22L77.5 28L50 14.5Z',
  'M14 22L18 72L25.6 67.6L22.5 28Z',
  'M86 22L82 72L74.4 67.6L77.5 28Z',
  'M18 72L50 98L50 87L25.6 67.6Z',
  'M82 72L50 98L50 87L74.4 67.6Z',
  'M50 14.5L22.5 28L25.6 67.6L50 87Z',
  'M50 14.5L77.5 28L74.4 67.6L50 87Z',
];
const RED = ['#d84040', '#9c1c1c', '#a81f1f', '#6a1111', '#7a1616', '#4c0b0b', '#821818', '#6b1212'];
const GRAY = ['#6e7074', '#4a4c4f', '#4b4d50', '#343638', '#36383a', '#242527', '#232425', '#1b1c1d'];
/** El borde de plata del último título. */
const SILVER = ['#f4f4f4', '#b4b7bb', '#c4c6c9', '#85888d', '#8e9195', '#5e6166', '#821818', '#6b1212'];

type Piece = readonly [color: string, d: string];
const ROOF: Piece[] = [
  ['#f4f4f4', 'M50 -12L6 10L9 27L50 -1Z'],
  ['#b4b7bb', 'M50 -12L94 10L91 27L50 -1Z'],
];
const SIDES: Piece[] = [
  ['#c4c6c9', 'M10 33L1 28L3 60L14 84Z'],
  ['#85888d', 'M90 33L99 28L97 60L86 84Z'],
];
const WINGS: Piece[] = [
  ['#a81f1f', 'M-2 29L-11 24L-9 52L2 76Z'],
  ['#6a1111', 'M102 29L111 24L109 52L98 76Z'],
];
const TIP = ['M50 102L20 78.5L23 88L50 116Z', 'M50 102L80 78.5L77 88L50 116Z'];
const CROWN: Piece[] = [
  ['#d84040', 'M50 -26L10 -4L13 11L50 -17Z'],
  ['#9c1c1c', 'M50 -26L90 -4L87 11L50 -17Z'],
];

type Frame = { box: readonly [x: number, y: number, width: number, height: number]; pieces: Piece[] };
const PLAIN: Frame = { box: [8, 0, 84, 102], pieces: [] };
/** Uno por título; el primero es el escudo solo. */
const FRAMES: readonly Frame[] = [
  PLAIN,
  PLAIN,
  { box: [2, -16, 96, 118], pieces: ROOF },
  { box: [-4, -16, 108, 118], pieces: [...ROOF, ...SIDES] },
  {
    box: [-14, -16, 128, 134],
    pieces: [...ROOF, ...SIDES, ...WINGS, ['#8e9195', TIP[0]], ['#5e6166', TIP[1]]],
  },
  {
    box: [-14, -30, 128, 148],
    pieces: [...CROWN, ...ROOF, ...SIDES, ...WINGS, ['#d84040', TIP[0]], ['#6a1111', TIP[1]]],
  },
];
/** El centro de lo que va adentro, en las medidas del dibujo. */
const MIDDLE = 50.5;

export const frameBox = (frame: number) => FRAMES[frame].box;

/** Solo las caras, para meterlas en otro dibujo. */
export function ShieldFaces({ frame = 0, gray }: { frame?: number; gray?: boolean }) {
  const colors = gray ? GRAY : frame === FRAMES.length - 1 ? SILVER : RED;
  const all: Piece[] = [...FACES.map((d, i): Piece => [colors[i], d]), ...FRAMES[frame].pieces];
  return all.map(([color, d]) => (
    // El borde del mismo color tapa la raya que queda entre dos caras.
    <Path key={d} d={d} fill={color} stroke={color} strokeWidth={0.3} strokeLinejoin="round" />
  ));
}

export function Shield({
  height,
  frame = 0,
  gray,
  dim,
  children,
}: {
  height: number;
  /** Cuántos títulos se llevan. */
  frame?: number;
  gray?: boolean;
  /** Apagado: todavía no se gana. */
  dim?: boolean;
  /** Va centrado en el escudo; recibe cuánto mide una unidad del dibujo. */
  children?: (unit: number) => ReactNode;
}) {
  const [x, y, w, h] = FRAMES[frame].box;
  const unit = height / h;
  return (
    <View style={{ width: w * unit, height }}>
      <Svg width={w * unit} height={height} viewBox={`${x} ${y} ${w} ${h}`}>
        <G opacity={dim ? 0.38 : 1}>
          <ShieldFaces frame={frame} gray={gray} />
        </G>
      </Svg>
      {children ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: (MIDDLE - y) * unit - height,
            height: height * 2,
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}>
          {children(unit)}
        </View>
      ) : null}
    </View>
  );
}
