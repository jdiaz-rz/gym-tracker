import { Appearance } from 'react-native';

import { type Palette, palettes } from '..';
import { LIGHT_TONES } from '../light-tones';
import { getScheme, parseScheme, setScheme } from '../scheme';

jest.mock('react-native', () => ({
  Appearance: { getColorScheme: () => 'light', setColorScheme: jest.fn(), addChangeListener: jest.fn() },
  Platform: { OS: 'android' },
}));

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

describe.each(Object.entries(palettes) as [string, Palette][])('el tema %s', (_, c) => {
  test.each(['background', 'surface', 'panel'] as const)('la letra se lee sobre %s', (back) => {
    for (const ink of ['text', 'textSoft', 'textMuted', 'textFaint', 'warning'] as const)
      expect([ink, contrast(c[ink], c[back]) >= 4.5]).toEqual([ink, true]);
  });

  test('la letra se lee sobre el rojo', () => {
    expect(contrast(c.onAccent, c.accent)).toBeGreaterThan(4.5);
    expect(contrast(c.onAccentMuted, c.accent)).toBeGreaterThan(4.5);
  });
});

test('el oscuro deja los colores sueltos como están y el claro usa su pareja', () => {
  expect(palettes.dark.tone('#333333')).toBe('#333333');
  expect(palettes.light.tone('#333333')).toBe('#C8C8C8');
});

test('las parejas son colores completos', () => {
  for (const [dark, pair] of Object.entries(LIGHT_TONES)) {
    expect(dark).toMatch(/^#[0-9A-F]{6}$/);
    expect(pair).toMatch(/^#[0-9A-F]{6}$/);
  }
});

test('sin haber elegido, o con algo raro, el tema es el oscuro', () => {
  expect(parseScheme(null)).toBe('oscuro');
  expect(parseScheme('azul')).toBe('oscuro');
  expect(parseScheme('auto')).toBe('auto');
});

test.each([
  ['auto', 'unspecified'],
  ['claro', 'light'],
  ['oscuro', 'dark'],
] as const)('elegir %s también cambia las ventanas de Android', (choice, native) => {
  setScheme(choice);
  expect(getScheme()).toBe(choice);
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith(native);
});
