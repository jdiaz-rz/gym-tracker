// El icono de cada tipo de salida del plan.
import type { OutingKind } from '@/domain/outing-plan';
import type { IconName } from '@/ui/icon';

export const KIND_ICON = { suave: 'easy', larga: 'long', rapida: 'fast' } as const satisfies Record<
  OutingKind,
  IconName
>;
