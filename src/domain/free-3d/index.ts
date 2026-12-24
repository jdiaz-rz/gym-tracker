// Qué dibujo usa cada variante con peso libre. Un ejercicio nuevo es una pose en función del recorrido (0 a 1).
import type { Machine3D } from '../machine-3d/types';
import { dumbbellCurl } from './arms';
import { benchPress } from './chest';
import { barbellSquat } from './legs';

export const FREE_MODELS: Record<string, Machine3D> = {
  'press-banca.barra': benchPress,
  'curl-mancuernas.de-pie': dumbbellCurl,
  'sentadilla.barra': barbellSquat,
};
