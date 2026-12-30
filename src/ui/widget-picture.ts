// La figura de un ejercicio para los widgets.
import { Image } from 'react-native';

import { drawingOf } from '@/domain/machine-3d';
import type { Drawn } from '@/domain/widget-card';

import { figureSexNow } from './current-figure';
import { EXERCISE_PICTURES } from './exercise-pictures';

/** Con qué nombre quedó dentro de la app instalada (en iPhone, dónde está); vacío si no tiene. */
export function pictureName(drawn?: Drawn): string {
  const source = drawn && EXERCISE_PICTURES[drawingOf(drawn)]?.[figureSexNow()];
  return source ? (Image.resolveAssetSource(source)?.uri ?? '') : '';
}
