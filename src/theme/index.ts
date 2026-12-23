// Tokens de diseño, tomados del tablero de Julián: fondo casi negro, texto claro y un solo acento rojo.
// El rojo se reserva a superficies, bordes e iconos (no tiene contraste suficiente como texto);
// las alertas usan ámbar para no confundirse con él.
import { createContext, useContext } from 'react';
import type { TextStyle } from 'react-native';

export type Palette = {
  background: string;
  /** Paneles: tarjetas y encabezados. */
  surface: string;
  /** Fondo de los grupos de opciones y de lo que flota. */
  surfaceRaised: string;
  /** El panel de adentro de lo que se está editando. */
  panel: string;
  /** Botones dentro de un panel (− y +). */
  control: string;
  border: string;
  /** Raya entre renglones de una lista. */
  line: string;
  text: string;
  textSoft: string;
  textMuted: string;
  textFaint: string;
  /** El nombre de lo que no se está editando mientras hay otro abierto. */
  dimmed: string;
  /** Único color de acento: acción principal y lo de hoy. */
  accent: string;
  /** El rojo fino de los iconos y las barras. */
  accentBright: string;
  onAccent: string;
  /** Texto secundario encima del rojo. */
  onAccentMuted: string;
  warning: string;
  switchOn: string;
  switchOff: string;
};

export const palettes: Record<'dark' | 'light', Palette> = {
  dark: {
    background: '#0A0A0A',
    surface: '#141414',
    surfaceRaised: '#1C1C1C',
    panel: '#1F1F1F',
    control: '#242424',
    border: '#2A2A2A',
    line: '#222222',
    text: '#F2F2F2',
    textSoft: '#C9C9C9',
    textMuted: '#A3A3A3',
    textFaint: '#8A8A8A',
    dimmed: '#B4B4B4',
    accent: '#761414',
    accentBright: '#B32424',
    onAccent: '#FFFFFF',
    onAccentMuted: '#F0D2D2',
    warning: '#D9A441',
    switchOn: '#8A1818',
    switchOff: '#3A3A3A',
  },
  light: {
    background: '#F5F5F5',
    surface: '#FFFFFF',
    surfaceRaised: '#EDEDED',
    panel: '#F2F2F2',
    control: '#E4E4E4',
    border: '#D6D6D6',
    line: '#E2E2E2',
    text: '#0A0A0A',
    textSoft: '#333333',
    textMuted: '#525252',
    textFaint: '#6B6B6B',
    dimmed: '#4A4A4A',
    accent: '#761414',
    accentBright: '#B32424',
    onAccent: '#FFFFFF',
    onAccentMuted: '#F0D2D2',
    warning: '#9A6B00',
    switchOn: '#8A1818',
    switchOff: '#B8B8B8',
  },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** `sm` controles pequeños, `md` botones, `lg` paneles. */
export const radius = { sm: 10, md: 14, lg: 22, pill: 999 } as const;

/** Área táctil mínima (48 dp), pensada para usar con las manos sudadas o con guantes. */
export const touch = 48;

/** Ancho máximo del contenido, centrado en pantallas anchas (web/escritorio). */
export const contentWidth = { width: '100%', maxWidth: 720, alignSelf: 'center' } as const;

export const FONT_FAMILY = 'Archivo';

/** La letra con su grosor y su ancho (100 normal, 125 lo más ancha). Un solo archivo trae todos. */
export function typeface(weight = 400, width = 100): TextStyle {
  return { fontFamily: FONT_FAMILY, fontWeight: 'normal', fontVariationSettings: `'wght' ${weight}, 'wdth' ${width}` };
}

type FontToken = { fontSize: number; lineHeight: number; weight: number; width?: number; letterSpacing?: number };

export const font = {
  /** El día de hoy, en el encabezado de Hoy. */
  hero: { fontSize: 42, lineHeight: 43, weight: 650, width: 122, letterSpacing: -1 },
  /** Título de una pestaña o pantalla. */
  title: { fontSize: 38, lineHeight: 41, weight: 650, width: 118, letterSpacing: -0.76 },
  /** Título de pantalla largo, como el nombre de un ejercicio. */
  titleLong: { fontSize: 31, lineHeight: 35, weight: 650, width: 118, letterSpacing: -0.62 },
  /** Un número grande que se lee de lejos. */
  number: { fontSize: 34, lineHeight: 37, weight: 600, width: 118, letterSpacing: -0.68 },
  heading: { fontSize: 20, lineHeight: 26, weight: 600, width: 112, letterSpacing: -0.2 },
  subheading: { fontSize: 17, lineHeight: 22, weight: 600 },
  body: { fontSize: 15, lineHeight: 21, weight: 400 },
  small: { fontSize: 14, lineHeight: 19, weight: 400 },
  label: { fontSize: 14, lineHeight: 19, weight: 500 },
} as const satisfies Record<string, FontToken>;

/** Dentro del panel de lo que se está editando, que es más claro: los botones suben de tono y las opciones bajan. */
const focusDark: Palette = { ...palettes.dark, control: '#303030', border: '#3D3D3D', surfaceRaised: '#111111' };
export const FocusPanelContext = createContext(false);

/** Paleta activa. Fija en oscuro hasta que exista la preferencia de tema en ajustes. */
export function useTheme(): Palette {
  return useContext(FocusPanelContext) ? focusDark : palettes.dark;
}
