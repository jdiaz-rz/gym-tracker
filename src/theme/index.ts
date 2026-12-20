// Tokens de diseño: paleta monocromática con un único acento rojo oscuro.
// El acento se reserva a superficies, bordes e iconos (no tiene contraste suficiente como texto);
// las alertas usan ámbar para no confundirse con él.

export type Palette = {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  /** Único color de acento: acciones principales, marcas, bordes e iconos activos. */
  accent: string;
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
    accent: '#761414',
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
    accent: '#761414',
    onAccent: '#FFFFFF',
    warning: '#9A6B00',
  },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

/** Área táctil mínima (48 dp), pensada para usar con las manos sudadas o con guantes. */
export const touch = 48;

/** Ancho máximo del contenido, centrado en pantallas anchas (web/escritorio). */
export const contentWidth = { width: '100%', maxWidth: 720, alignSelf: 'center' } as const;

export const font = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  small: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
} as const;

/** Paleta activa. Fija en oscuro hasta que exista la preferencia de tema en ajustes. */
export function useTheme(): Palette {
  return palettes.dark;
}
