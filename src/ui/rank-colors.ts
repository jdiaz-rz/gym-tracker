// Los colores de cada rango, como en los tableros «Rangos» y «Cuerpo por rangos» del diseño de Julián.
import type { WorkLevel } from '@/domain/muscle-work';
import type { Rank } from '@/domain/ranks';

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

export const NO_RANK_TONES: Tones = { base: '#2B2B2B', light: '#404040', shade: '#1C1C1C' };

/** El color del nombre del rango: algunos van más claros, para leerse sobre negro. */
export const RANK_TEXT: Record<Rank, string> = {
  hierro: '#AAA39D',
  bronce: '#D58F5B',
  plata: '#D5DAE0',
  oro: '#EBBD2F',
  esmeralda: '#35CF8C',
  diamante: '#8FE3F5',
  rubi: '#FF5C82',
};

/** «Esta semana»: del gris al rojo según las series. */
export const WORK_TONES: Record<WorkLevel, Tones> = {
  0: NO_RANK_TONES,
  1: { base: '#6E2424', light: '#854747', shade: '#4B1818' },
  2: { base: '#A82020', light: '#B64444', shade: '#721616' },
  3: { base: '#EC3B3B', light: '#EF5A5A', shade: '#A02828' },
};
