// El escudo facetado de los logros, de los avisos al día y de las fotos con candado: rojo si es algo ganado, gris si falta.
import { type ReactNode, useId } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

/** Las diez caras del borde, desde arriba y hacia la derecha; luego el centro y su mitad en sombra. */
const FACES = [
  'M50 2L69 10L66.7 17.7L50 10.7Z',
  'M69 10L90 14L82.4 20.7L66.7 17.7Z',
  'M90 14L92 46L83.9 44.8L82.4 20.7Z',
  'M92 46L81 75L74.3 70.1L83.9 44.8Z',
  'M81 75L50 99L50 88.9L74.3 70.1Z',
  'M50 99L19 75L25.7 70.1L50 88.9Z',
  'M19 75L8 46L16.1 44.8L25.7 70.1Z',
  'M8 46L10 14L17.6 20.7L16.1 44.8Z',
  'M10 14L31 10L33.3 17.7L17.6 20.7Z',
  'M31 10L50 2L50 10.7L33.3 17.7Z',
  'M50 10.7L66.7 17.7L82.4 20.7L83.9 44.8L74.3 70.1L50 88.9L25.7 70.1L16.1 44.8L17.6 20.7L33.3 17.7Z',
  'M50 10.7L66.7 17.7L82.4 20.7L83.9 44.8L74.3 70.1L50 88.9Z',
];
const RED = [
  '#e54e43',
  '#f06153',
  '#781313',
  '#540c0c',
  '#3f0808',
  '#801414',
  '#bc2724',
  '#e04a3f',
  '#f78275',
  '#f88b7e',
  '#9f1d1c',
  '#7a1313',
];
const GRAY = [
  '#64686e',
  '#72767c',
  '#222327',
  '#151619',
  '#0e0f11',
  '#25262a',
  '#404348',
  '#606369',
  '#888c92',
  '#8d9198',
  '#323439',
  '#222428',
];
const BOX = { x: 6, y: 0, width: 88, height: 101 };

export function Shield({
  height,
  gray,
  children,
}: {
  height: number;
  /** Todavía no se gana. */
  gray?: boolean;
  /** Va centrado en el escudo. */
  children: ReactNode;
}) {
  const width = widthOf(height);
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <Faces height={height} gray={gray} />
      <View style={{ marginTop: -2, pointerEvents: 'none' }}>{children}</View>
    </View>
  );
}

const widthOf = (height: number) => (BOX.width * height) / BOX.height;

/** `part`: solo ese pedazo. */
function Faces({ height, gray, part }: { height: number; gray?: boolean; part?: string }) {
  // En la web los recortes de todos los dibujos comparten nombres.
  const id = `escudo${useId().replace(/\W/g, '')}`;
  const colors = gray ? GRAY : RED;
  return (
    <Svg
      width={widthOf(height)}
      height={height}
      viewBox={`${BOX.x} ${BOX.y} ${BOX.width} ${BOX.height}`}
      style={{ position: 'absolute' }}>
      {part ? (
        <Defs>
          <ClipPath id={id}>
            <Path d={part} />
          </ClipPath>
        </Defs>
      ) : null}
      <G clipPath={part ? `url(#${id})` : undefined}>
        {FACES.map((d, i) => (
          // El borde del mismo color tapa la raya que queda entre dos caras.
          <Path key={d} d={d} fill={colors[i]} stroke={colors[i]} strokeWidth={0.35} strokeLinejoin="round" />
        ))}
      </G>
    </Svg>
  );
}

/** Partido en dos: algo falló. */
export function BrokenShield({ height }: { height: number }) {
  const size = { position: 'absolute', width: widthOf(height), height } as const;
  return (
    <View style={{ width: widthOf(height), height }}>
      <View style={[size, { transform: [{ translateX: -4 }, { translateY: 3 }, { rotate: '-4deg' }] }]}>
        <Faces height={height} part="M6 0H57L44.7 34.300L58.800 52.500L43 101H6Z" />
      </View>
      <View style={[size, { transform: [{ translateX: 4 }, { translateY: -2 }, { rotate: '4deg' }] }]}>
        <Faces gray height={height} part="M60.600 0H94V101H46.500L62.300 52.500L48.200 34.300Z" />
      </View>
    </View>
  );
}
