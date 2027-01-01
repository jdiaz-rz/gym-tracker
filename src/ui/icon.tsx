// Icono del diseño. Va siempre junto a un texto o dentro de un botón con nombre: por eso no se lee en voz alta.
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/theme';
import { EQUIPMENT_SHAPES } from '@/ui/equipment-shapes';
import { ICON_SHAPES } from '@/ui/icon-shapes';

/** Los pocos que usa la app y no están en el tablero, con el mismo trazo. */
const EXTRA = {
  up: [['path', { d: 'M6 14.5l6-6 6 6' }]],
  previous: [['path', { d: 'M15 5l-7 7 7 7' }]],
  close: [['path', { d: 'M6.7 6.7l10.6 10.6M17.3 6.7L6.7 17.3' }]],
  expand: [['path', { d: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' }]],
  /** Un triángulo lleno, para empezar o seguir. */
  go: [['path', { fill: 'currentColor', stroke: 'none', d: 'M6 3l15 9L6 21z' }]],
  /** Entrenar igual un día de descanso. */
  play: [
    ['circle', { cx: 12, cy: 12, r: 9.25 }],
    ['path', { fill: '#b32424', stroke: '#b32424', d: 'M9.750 7.750v8.500l7-4.250z' }],
  ],
  /** Pausar y terminar una salida, la señal del GPS, el candado y el mapa: del tablero de Running. */
  pause: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 3a9 9 0 0 1 0 18z' }],
    ['path', { strokeWidth: 2.6, d: 'M9.250 8.250v7.500M14.750 8.250v7.500' }],
  ],
  stop: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 3a9 9 0 0 1 0 18z' }],
    ['rect', { x: 8.25, y: 8.25, width: 7.5, height: 7.5, rx: 1, fill: 'currentColor', stroke: 'none' }],
  ],
  /** Terminar el entreno: el mismo de una salida, con el cuadro rojo. */
  finish: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 3a9 9 0 0 1 0 18z' }],
    ['rect', { x: 8.25, y: 8.25, width: 7.5, height: 7.5, rx: 1, fill: '#b32424', stroke: 'none' }],
  ],
  /** La pausa que se pone sola, y los intervalos. */
  autoPause: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 3a9 9 0 0 1 0 18z' }],
    ['path', { stroke: '#b32424', strokeWidth: 2.6, d: 'M9.250 8.250v7.500M14.750 8.250v7.500' }],
  ],
  intervals: [
    ['path', { d: 'M2.500 9h4M3.500 15h3' }],
    [
      'path',
      {
        fill: '#b32424',
        stroke: '#b32424',
        strokeWidth: 1,
        d: 'M14.500 3L8.500 13H12.500L10.500 21 18 10.500H13.500z',
      },
    ],
  ],
  eye: [
    ['path', { d: 'M2.500 12L7 7.250 12 5.500l5 1.750L21.500 12 17 16.750 12 18.500l-5-1.750z' }],
    [
      'path',
      {
        fill: 'currentColor',
        fillOpacity: 0.18,
        stroke: 'none',
        d: 'M12 5.500l5 1.750L21.500 12 17 16.750 12 18.500z',
      },
    ],
    ['circle', { cx: 12, cy: 12, r: 3.2, fill: '#b32424', stroke: 'none' }],
  ],
  /** El símbolo de la app. */
  level: [
    [
      'path',
      {
        fill: 'currentColor',
        stroke: 'none',
        transform: 'translate(-0.5 -0.5) scale(0.25)',
        d: 'M50 2.800L7.400 37.300L20.200 73.900L28.400 44.600L50 25.800L71.600 44.600L79.800 73.900L92.600 37.300Z',
      },
    ],
    [
      'path',
      {
        fill: '#b32424',
        stroke: 'none',
        transform: 'translate(-0.5 -0.5) scale(0.25)',
        d: 'M50 31.800L32.700 46.800L33.700 86.800L41.100 60L50 52.900L58.900 60L66.300 86.800L67.300 46.800Z',
      },
    ],
    [
      'path',
      {
        fill: 'currentColor',
        stroke: 'none',
        transform: 'translate(-0.5 -0.5) scale(0.25)',
        d: 'M50 58.900L43.500 68.100L50 97.600L56.500 68.100Z',
      },
    ],
  ],
  /** Se arrastra a los lados. */
  slide: [['path', { strokeWidth: 2, d: 'M9 6l-6 6 6 6M15 6l6 6-6 6' }]],
  /** El celular con algo guardado adentro. */
  phone: [
    ['rect', { x: 3.5, y: 3, width: 10, height: 18, rx: 1.5 }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M3.500 3h10v18h-10z' }],
    ['rect', { x: 10.5, y: 10, width: 10, height: 10, rx: 1.5, fill: '#b32424', stroke: 'none' }],
  ],
  /** La cinta de medir. */
  tape: [
    [
      'path',
      {
        fill: 'currentColor',
        fillOpacity: 0.18,
        stroke: 'none',
        d: 'M3 9.500v6.500a4.500 4.500 0 0 0 4.500 4.500H21V16H9.500z',
      },
    ],
    ['circle', { cx: 9.5, cy: 9.5, r: 6.5 }],
    ['path', { d: 'M3 9.500v6.500a4.500 4.500 0 0 0 4.500 4.500H21V16H9.500' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.8, d: 'M11.500 16.250v2M14.750 16.250v2M18 16.250v2' }],
    ['circle', { cx: 9.5, cy: 9.5, r: 2.3, fill: '#b32424', stroke: 'none' }],
  ],
  compare: [['path', { d: 'M9 6l-6 6 6 6M15 6l6 6-6 6' }]],
  signal: [
    ['path', { strokeWidth: 3, d: 'M4.500 20v-2.500M9.500 20v-6M14.500 20v-9.500' }],
    ['path', { stroke: '#b32424', strokeWidth: 3, d: 'M19.500 20V6' }],
  ],
  lock: [
    ['rect', { x: 4.75, y: 10.5, width: 14.5, height: 10, rx: 2 }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 10.500h7.250v10H12z' }],
    ['path', { d: 'M8 10.500V8a4 4 0 0 1 8 0v2.500' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M12 12.750l1.900 1.100-.7 3.900h-2.400l-.7-3.900z' }],
  ],
  share: [
    ['path', { d: 'M8.300 10.800l7-3.900M8.300 13.200l7 3.900' }],
    ['circle', { cx: 6, cy: 12, r: 2.75 }],
    ['circle', { cx: 17.75, cy: 5.5, r: 2.9, fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: 17.75, cy: 18.5, r: 2.9, fill: 'currentColor', stroke: 'none' }],
  ],
  /** El tamaño de una imagen y sus colores. */
  shape: [
    ['rect', { x: 3.5, y: 3, width: 10, height: 18, rx: 1.5 }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M3.500 3h10v18h-10z' }],
    ['rect', { x: 10.5, y: 10, width: 10, height: 10, rx: 1.5, fill: '#b32424', stroke: 'none' }],
  ],
  drop: [
    ['path', { d: 'M12 3l5.600 8.200a6.750 6.750 0 1 1-11.200 0z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M6.600 14.800h10.800a5.400 5.400 0 0 1-10.800 0z' }],
  ],
  map: [
    ['path', { d: 'M3 6.500L9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20z' }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M9 4l6 2.500V20l-6-2.500z' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M9 4v13.500M15 6.500V20' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.9, d: 'M5.500 15l3.500-4 6 3.500 3.500-5' }],
  ],
  /** El reloj y el pulso, del tablero «Tu reloj». */
  watch: [
    ['path', { d: 'M8.500 6l.7-3.500h5.600L15.500 6M8.500 18l.7 3.500h5.600L15.500 18' }],
    ['path', { d: 'M12 5.500l5.500 3.200v6.600L12 18.500l-5.500-3.200V8.700z' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.7, d: 'M8.500 12.200h1.700l1.300-2.700 1.500 5 1.100-2.300h1.400' }],
  ],
  pulse: [
    ['path', { d: 'M12 20L3.500 11.500V7L7 4l5 3 5-3 3.500 3v4.500z' }],
    ['path', { stroke: '#b32424', strokeWidth: 1.7, d: 'M3.800 11.800h4.700l1.500-3 2.500 5.500 1.500-2.500h6' }],
  ],
  /** La copia que sube a la nube. */
  cloud: [
    [
      'path',
      { d: 'M6.500 19L3 16v-3.500l3.250-2.250L8 6.250 12.500 4.500 16.750 6.750 17.500 10 21 12.250V16l-3.500 3z' },
    ],
    [
      'path',
      {
        fill: 'currentColor',
        fillOpacity: 0.18,
        stroke: 'none',
        d: 'M12.500 4.500L16.750 6.750 17.500 10 21 12.250V16l-3.500 3h-5z',
      },
    ],
    ['path', { stroke: '#b32424', strokeWidth: 2.2, d: 'M12 16.250V10.500M9.250 13L12 10.250 14.750 13' }],
  ],
  /** Un mensaje para mandar. */
  message: [
    ['path', { d: 'M3.750 4.500h16.500v12h-8.500L7 20.500v-4H3.750z' }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 4.500h8.250v12H12z' }],
    ['path', { stroke: '#b32424', strokeWidth: 2.2, d: 'M7.500 8.750h9M7.500 12.250h5.500' }],
  ],
  /** La carpeta donde quedan las copias. */
  folder: [
    ['path', { d: 'M3 6h6.500l2 2.500H21V19H3z' }],
    ['path', { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none', d: 'M12 8.500h9V19h-9z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M6.500 12.500h11l-1.500 3h-8z' }],
  ],
  /** Una hoja con algo escrito. */
  note: [
    ['path', { d: 'M4.750 3h10l4.500 4.500V21H4.750z' }],
    ['path', { fill: '#b32424', stroke: 'none', d: 'M14.750 3v4.500h4.500z' }],
    ['path', { d: 'M14.750 3v4.500h4.500M8.500 12.250h7M8.500 10v4.500M15.500 10v4.500' }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M8 17.750h8' }],
  ],
  /** Algo que llegó y no se sabe qué es. */
  unknown: [
    ['rect', { x: 3, y: 5, width: 13, height: 16, rx: 1.5 }],
    ['path', { strokeWidth: 1.2, strokeOpacity: 0.62, d: 'M6 13.500h7M6 17h5' }],
    ['circle', { cx: 17, cy: 7, r: 5, fill: '#b32424', stroke: 'none' }],
    [
      'path',
      {
        stroke: '#ffffff',
        d: 'M15.500 5.900c0-1 .7-1.500 1.500-1.500s1.500.5 1.500 1.300c0 1-1.500 1.100-1.500 2.200M17 9v1',
      },
    ],
  ],
  /** La copa: metas y récords. */
  cup: [
    ['path', { fill: '#b32424', stroke: 'none', d: 'M6.75 3H12v10.5H9.5L6.75 9z' }],
    ['path', { fill: '#6e1212', stroke: 'none', d: 'M12 3h5.25v6L14.5 13.5H12z' }],
    ['path', { d: 'M6.75 3h10.5v6L14.5 13.5h-5L6.75 9z' }],
    [
      'path',
      {
        d: 'M6.75 4.75H3v3.5l4.5 2.75M17.25 4.75H21v3.5l-4.5 2.75M12 13.5v3.75M9 17.25h6M7 21h10v-1.5l-2-2.25H9L7 19.5z',
      },
    ],
    [
      'path',
      {
        fill: 'currentColor',
        stroke: 'none',
        d: 'M12 4.6l1.1 2.2 2.4.35-1.75 1.7.4 2.4L12 10.1l-2.15 1.15.4-2.4L8.5 7.15l2.4-.35z',
      },
    ],
  ],
  /** Más o menos igual: cuánto cuesta el peso en otra máquina. */
  about: [
    [
      'path',
      {
        stroke: '#b32424',
        strokeWidth: 2.4,
        strokeLinecap: 'round',
        d: 'M4 9.5c2.7-3 5.3-3 8 0s5.3 3 8 0M4 16c2.7-3 5.3-3 8 0s5.3 3 8 0',
      },
    ],
  ],
} as const;
const SHAPES = { ...ICON_SHAPES, ...EXTRA, ...EQUIPMENT_SHAPES };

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
  /** Sin rojo: para fondos rojos y para lo que no está activo. `macizo`: lo que era rojo, sin aclarar. */
  mono?: boolean | 'macizo';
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
      {/* Con `key`: al cambiar de icono en el mismo sitio, Android pinta de negro lo que el anterior sí tenía y este no. */}
      <Svg key={name} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={1.5}>
        {SHAPES[name].map(([tag, props], i) => {
          const Tag = TAGS[tag as keyof typeof TAGS];
          return <Tag key={i} {...paint(props, ink, mono)} />;
        })}
      </Svg>
    </View>
  );
}

function paint(props: Record<string, string | number>, ink: string, mono: boolean | 'macizo') {
  const out: Record<string, string | number> = { ...props };
  for (const key of ['fill', 'stroke'] as const) {
    const value = out[key];
    if (value === 'currentColor') out[key] = ink;
    else if (mono && REDS.has(String(value))) {
      out[key] = ink;
      if (key === 'fill' && mono !== 'macizo') out.fillOpacity = 0.4;
    }
  }
  return out;
}
