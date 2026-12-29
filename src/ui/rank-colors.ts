// Los colores de cada rango, como en los tableros «Rangos» y «Cuerpo por rangos» del diseño de Julián.
import type { WorkLevel } from '@/domain/muscle-work';
import type { Rank } from '@/domain/ranks';
import { useTheme } from '@/theme';
import { useTint } from '@/ui/body-tint';

/** Los tres tonos con que se pinta un músculo: el suyo, la cara con luz y la que queda en sombra. */
export type Tones = { base: string; light: string; shade: string };

export const RANK_TONES: Record<Rank, Tones> = {
  hierro: { base: '#77706B', light: '#908A84', shade: '#514B47' },
  bronce: { base: '#B8713F', light: '#D08C5A', shade: '#814A25' },
  plata: { base: '#C3CAD1', light: '#DCE0E4', shade: '#88919B' },
  oro: { base: '#EBBD2F', light: '#F5D15F', shade: '#A97C18' },
  esmeralda: { base: '#1FB978', light: '#4FD49B', shade: '#0D7C50' },
  diamante: { base: '#8FE3F5', light: '#BAEFFA', shade: '#41A8CB' },
  rubi: { base: '#F0305E', light: '#F86688', shade: '#A6103A' },
};

/** Lo que cambia con el tema: en claro el nombre va más oscuro para que se lea, y más series es más oscuro. */
type Themed = {
  /** Un músculo sin rango o sin series. */
  none: Tones;
  /** El nombre del rango. */
  text: Record<Rank, string>;
  /** «Esta semana», según las series. */
  work: Record<Exclude<WorkLevel, 0>, Tones>;
};

const DARK: Themed = {
  none: { base: '#2B2B2B', light: '#404040', shade: '#1C1C1C' },
  text: {
    hierro: '#AAA39D',
    bronce: '#D58F5B',
    plata: '#D5DAE0',
    oro: '#EBBD2F',
    esmeralda: '#35CF8C',
    diamante: '#8FE3F5',
    rubi: '#FF5C82',
  },
  work: {
    1: { base: '#6E2424', light: '#854747', shade: '#4B1818' },
    2: { base: '#A82020', light: '#B64444', shade: '#721616' },
    3: { base: '#EC3B3B', light: '#EF5A5A', shade: '#A02828' },
  },
};

const LIGHT: Themed = {
  none: { base: '#D2D2D2', light: '#ABABAB', shade: '#E9E9E9' },
  text: {
    hierro: '#6B645F',
    bronce: '#8F4F22',
    plata: '#5D6874',
    oro: '#846000',
    esmeralda: '#0B7A4B',
    diamante: '#1A7394',
    rubi: '#B3123F',
  },
  work: {
    1: { base: '#E3A0A0', light: '#EBB9B9', shade: '#CF8080' },
    2: { base: '#C63C3C', light: '#D56060', shade: '#A02A2A' },
    3: { base: '#851010', light: '#A52222', shade: '#640A0A' },
  },
};

/** Lo de la semana sigue al color que se eligió; los rangos no. */
export function useRankColors(): Themed {
  const { light } = useTheme();
  const { work } = useTint().tones;
  const base = light ? LIGHT : DARK;
  return work ? { ...base, work: work[light ? 'light' : 'dark'] } : base;
}
