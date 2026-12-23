// El color de cada rango. El rojo del rubí es más vivo que el de la app, para que se note.
import type { Rank } from '@/domain/ranks';

export const RANK_COLORS: Record<Rank, string> = {
  hierro: '#7D6B5D',
  bronce: '#B8733F',
  plata: '#C9CED3',
  oro: '#E0B030',
  esmeralda: '#1FB877',
  diamante: '#74DDF2',
  rubi: '#FF2F55',
};
