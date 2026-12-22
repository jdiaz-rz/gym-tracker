// Máquinas en 3D: qué variante de fábrica tiene dibujo. Una máquina nueva es otra lista de piezas aquí.
import { CABLE_MODELS } from './cable';
import { FLY_MODELS } from './fly';
import { hackSquat } from './hack';
import { HIP_MODELS } from './hip';
import { LEG_CURL_MODELS } from './leg-curl';
import { legPress45 } from './leg-press';
import { preacherCurl } from './preacher';
import { PRESS_MODELS } from './press';
import { SEATED_MODELS } from './seated';
import { SMITH_MODELS } from './smith';
import { tRow } from './t-row';
import { TORSO_MODELS } from './torso';
import type { Machine3D } from './types';

export { PART_SETTING, moved } from './types';
export type { Cable, CableEnd, Finish, Machine3D, Motion, PartId, Piece, Vec3 } from './types';

const MODELS: Record<string, Machine3D> = {
  'prensa.45': legPress45,
  'sentadilla-hack.maquina': hackSquat,
  ...CABLE_MODELS,
  ...SEATED_MODELS,
  ...PRESS_MODELS,
  ...SMITH_MODELS,
  ...LEG_CURL_MODELS,
  ...FLY_MODELS,
  ...HIP_MODELS,
  ...TORSO_MODELS,
  'curl-predicador.maquina': preacherCurl,
  'remo-t.maquina': tRow,
};

/** Modelo de una variante de fábrica, o null si todavía no tiene. */
export function machine3D(variantId: string): Machine3D | null {
  return Object.hasOwn(MODELS, variantId) ? MODELS[variantId] : null;
}

export const MODELED_VARIANTS = Object.keys(MODELS);
