// Los grises y rojos con que se pinta un cuerpo que no va por rangos, en los dos temas. Cada uno son tres tonos: el del
// músculo, su cara con luz y la que queda en sombra.
import type { Tones } from '@/ui/rank-colors';

type Both<T> = Record<'dark' | 'light', T>;

/** Un músculo encendido: igual en los dos temas. */
export const LIT: Tones = { base: '#9C1C1C', light: '#BC3535', shade: '#6E1212' };

export const OFF: Both<Tones> = {
  dark: { base: '#2E2E2E', light: '#3D3D3D', shade: '#232323' },
  light: { base: '#CDCDCD', light: '#D8D8D8', shade: '#9C9C9C' },
};

/** El que ayuda en un ejercicio. */
export const SOFT: Both<Tones> = {
  dark: { base: '#5C2A2A', light: '#703636', shade: '#431D1D' },
  light: { base: '#DC9A9A', light: '#E3AEAE', shade: '#A17070' },
};

/** Los dos cuerpos de «Con quién comparar». */
export const COMPARE: Both<Tones> = {
  dark: { base: '#4A4A4A', light: '#626262', shade: '#343434' },
  light: { base: '#969696', light: '#A4A4A4', shade: '#696969' },
};

/** La bienvenida: el cuerpo de ayer en gris y el de hoy en rojo. */
type Whole = { muscle: Tones; plain: Tones };
const TODAY: Tones = { base: '#A81F1F', light: '#B33C3C', shade: '#761616' };
export const WELCOME: Both<{ yesterday: Whole; today: Whole }> = {
  dark: {
    yesterday: {
      muscle: { base: '#3D3D3D', light: '#565656', shade: '#2B2B2B' },
      plain: { base: '#262626', light: '#363636', shade: '#1B1B1B' },
    },
    today: { muscle: TODAY, plain: { base: '#343434', light: '#4E4E4E', shade: '#242424' } },
  },
  light: {
    yesterday: {
      muscle: { base: '#C6C6C6', light: '#CDCDCD', shade: '#A6A6A6' },
      plain: { base: '#E4E4E4', light: '#E8E8E8', shade: '#CFCFCF' },
    },
    today: { muscle: TODAY, plain: { base: '#C4C4C4', light: '#CCCCCC', shade: '#878787' } },
  },
};

/** Los cuerpos pequeños, de dos colores. */
export const SPOT = {
  normal: { dark: { on: '#B32424', off: '#3A3A3A' }, light: { on: '#B32424', off: '#B8B8B8' } },
  /** Sobre el renglón rojo de hoy. */
  onRed: { dark: { on: '#FFFFFF', off: '#5A0E0E' }, light: { on: '#FFFFFF', off: '#5A0E0E' } },
  /** Una rutina que no es la activa. */
  quiet: { dark: { on: '#8F2020', off: '#333333' }, light: { on: '#C65F5F', off: '#C8C8C8' } },
  /** Un día de descanso: apenas se ve. */
  rest: { dark: { on: '#1F1F1F', off: '#1F1F1F' }, light: { on: '#EBEBEB', off: '#EBEBEB' } },
  /** Las zonas de Ejercicios: la elegida y las demás. */
  chosen: { dark: { on: '#B32424', off: '#333333' }, light: { on: '#B32424', off: '#C8C8C8' } },
  plain: { dark: { on: '#7A7A7A', off: '#2C2C2C' }, light: { on: '#767676', off: '#D0D0D0' } },
} as const;
export type SpotTone = keyof typeof SPOT;
