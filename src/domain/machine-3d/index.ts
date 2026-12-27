// Máquinas en 3D: qué variante de fábrica tiene dibujo. Una máquina nueva es otra lista de piezas aquí.
import { ARM_MODELS } from './arms';
import { ASSISTED_MODELS } from './assisted';
import { CABLE_MODELS } from './cable';
import { CALF_MODELS } from './calf';
import { FREE_MODELS } from '../free-3d';
import { FLY_MODELS } from './fly';
import { GLUTE_MODELS } from './glute';
import { hackSquat } from './hack';
import { HIP_MODELS } from './hip';
import { LEG_CURL_MODELS } from './leg-curl';
import { legPress45 } from './leg-press';
import { legPressFlat } from './leg-press-flat';
import { PREACHER_MODELS } from './preacher';
import { PRESS_MODELS } from './press';
import { SEATED_MODELS } from './seated';
import { shrug } from './shrug';
import { SMITH_MODELS } from './smith';
import { tRow } from './t-row';
import { TORSO_MODELS } from './torso';
import type { Machine3D } from './types';

export { type Grip, gripOf, workingHand } from './grip';
export { PART_SETTING, moved, placedIn } from './types';
export type { Cable, CableEnd, Finish, Machine3D, Motion, PartId, Person, Piece, Vec3 } from './types';

const MODELS: Record<string, Machine3D> = {
  'prensa.45': legPress45,
  'prensa.horizontal': legPressFlat,
  'sentadilla-hack.maquina': hackSquat,
  ...CABLE_MODELS,
  ...SEATED_MODELS,
  ...PRESS_MODELS,
  ...SMITH_MODELS,
  ...LEG_CURL_MODELS,
  ...FLY_MODELS,
  ...HIP_MODELS,
  ...TORSO_MODELS,
  ...PREACHER_MODELS,
  ...ARM_MODELS,
  ...ASSISTED_MODELS,
  ...CALF_MODELS,
  ...GLUTE_MODELS,
  'encogimientos.maquina': shrug,
  'remo-t.maquina': tRow,
  ...FREE_MODELS,
};

/** Modelo de una variante de fábrica, o null si no tiene (las que agrega cada persona). */
export function machine3D(variantId: string): Machine3D | null {
  return Object.hasOwn(MODELS, variantId) ? MODELS[variantId] : null;
}

/** De qué variante de fábrica sale el dibujo: la elegida a mano o, si no hay o ya no existe, la suya. */
export const drawingOf = (v: { like: string; drawing: string | null }): string =>
  v.drawing && machine3D(v.drawing) ? v.drawing : v.like;

export const MODELED_VARIANTS = Object.keys(MODELS);
