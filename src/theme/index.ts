// Colores y medidas de la app: escala de negros y blancos con detalles en rojo oscuro.
// Las alertas (molestias, avisos) usan ámbar para no confundirse con el acento rojo.

export type Palette = {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  /** Relleno de botones principales (texto blanco encima). */
  accent: string;
  /** Acento para texto, bordes y detalles sobre el fondo. */
  accentText: string;
  onAccent: string;
  warning: string;
};

export const palettes: Record<'dark' | 'light', Palette> = {
  dark: {
    background: '#0A0A0A',
    surface: '#141414',
    surfaceRaised: '#1E1E1E',
    border: '#2A2A2A',
    text: '#F2F2F2',
    textMuted: '#A3A3A3',
    textFaint: '#6B6B6B',
    accent: '#8E1B1B',
    accentText: '#D14B4B',
    onAccent: '#FFFFFF',
    warning: '#D9A441',
  },
  light: {
    background: '#F5F5F5',
    surface: '#FFFFFF',
    surfaceRaised: '#EDEDED',
    border: '#D6D6D6',
    text: '#0A0A0A',
    textMuted: '#525252',
    textFaint: '#8A8A8A',
    accent: '#8E1B1B',
    accentText: '#8E1B1B',
    onAccent: '#FFFFFF',
    warning: '#9A6B00',
  },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

/** Tamaño mínimo para tocar con comodidad (manos sudadas en el gym). */
export const touch = 48;

/** En pantallas anchas (PC) el contenido no se estira: queda centrado con este ancho máximo. */
export const contentWidth = { width: '100%', maxWidth: 720, alignSelf: 'center' } as const;

export const font = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  small: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
} as const;

/** Tema activo. Por ahora siempre oscuro; el cambio a claro llegará con la pantalla de ajustes. */
export function useTheme(): Palette {
  return palettes.dark;
}
