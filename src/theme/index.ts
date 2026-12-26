// Tokens de diseño, tomados de los tableros de Julián («Tema claro» trae las parejas de cada color): fondo casi negro
// o gris claro, y un solo acento rojo, que es igual en los dos.
// El rojo se reserva a superficies, bordes e iconos (no tiene contraste suficiente como texto);
// las alertas usan ámbar para no confundirse con él.
import { createContext, useContext } from 'react';
import type { TextStyle } from 'react-native';

import { LIGHT_TONES, type Tone } from './light-tones';
import { useIsLight } from './scheme';

export type Palette = {
  light: boolean;
  /** Un color suelto: se escribe el del oscuro y en el claro sale su pareja. */
  tone: (dark: Tone) => string;
  background: string;
  /** Paneles: tarjetas y encabezados. */
  surface: string;
  /** Fondo de lo que se elige dentro de un panel. */
  surfaceRaised: string;
  /** Lo que flota encima de la pantalla. */
  floating: string;
  /** Un campo para escribir. */
  field: string;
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
  /** Lo que tapa la pantalla detrás de una ventana. */
  veil: string;
};

export const palettes: Record<'dark' | 'light', Palette> = {
  dark: {
    light: false,
    tone: (dark) => dark,
    background: '#0A0A0A',
    surface: '#141414',
    surfaceRaised: '#1C1C1C',
    floating: '#1C1C1C',
    field: '#1C1C1C',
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
    veil: 'rgba(6,6,6,0.82)',
  },
  light: {
    light: true,
    tone: (dark) => LIGHT_TONES[dark],
    background: '#F0F0F0',
    surface: '#FFFFFF',
    surfaceRaised: '#E3E3E3',
    floating: '#FFFFFF',
    field: '#FFFFFF',
    panel: '#F2F2F2',
    control: '#E4E4E4',
    border: '#D6D6D6',
    line: '#E2E2E2',
    text: '#0F0F0F',
    textSoft: '#333333',
    textMuted: '#585858',
    textFaint: '#686868',
    dimmed: '#4A4A4A',
    accent: '#761414',
    accentBright: '#B32424',
    onAccent: '#FFFFFF',
    onAccentMuted: '#F0D2D2',
    warning: '#8F5A00',
    switchOn: '#8A1818',
    switchOff: '#B8B8B8',
    veil: 'rgba(20,20,20,0.49)',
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

/**
 * Dónde está dibujado algo. `card`: en una tarjeta, que en el claro es blanca y no gris como el fondo. `panel`: dentro de lo que se está editando, donde los botones suben de tono y las opciones
 * bajan. `float`: en lo que se abre encima de la pantalla, que en el claro es blanco y ahí las opciones se oscurecen. `red`: encima del rojo, que es igual en los dos temas y por eso usa siempre los colores del oscuro.
 */
export type Zone = 'page' | 'card' | 'panel' | 'float' | 'red';
export const ZoneContext = createContext<Zone>('page');

const cards: typeof palettes = {
  dark: palettes.dark,
  light: { ...palettes.light, surfaceRaised: '#E9E9E9', field: '#F2F2F2' },
};

const panels: typeof palettes = {
  dark: { ...palettes.dark, control: '#303030', border: '#3D3D3D', surfaceRaised: '#111111' },
  light: { ...palettes.light, control: '#DADADA', border: '#C6C6C6', surfaceRaised: '#FCFCFC' },
};

const floats: typeof palettes = {
  dark: panels.dark,
  light: { ...panels.light, surfaceRaised: '#E9E9E9' },
};

/** Los colores de aquí: según el tema elegido y dónde se está dibujando. */
export function useTheme(): Palette {
  const zone = useContext(ZoneContext);
  const scheme = useIsLight() && zone !== 'red' ? 'light' : 'dark';
  return (zone === 'panel' ? panels : zone === 'float' ? floats : zone === 'card' ? cards : palettes)[scheme];
}
