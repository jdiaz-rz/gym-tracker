// Cómo se llaman los títulos y lo que se gana con los niveles.
import { type Reward, frameOf } from '@/domain/level-rewards';
import type { Sex } from '@/domain/profile';
import type { Dict } from '@/i18n/es';

/** El título de ese nivel; `null` antes del primero. */
export const titleOf = (level: number, t: Dict, sex: Sex): string | null =>
  (sex === 'mujer' ? t.level.titlesHer : t.level.titles)[frameOf(level) - 1] ?? null;

/** Cómo se llama, o con `won` la frase de que se ganó. */
export function rewardName(r: Reward, t: Dict, sex: Sex, won = false): string {
  const k = won ? t.level.won : t.level.rewards;
  if (r.kind === 'cuerpo') return k.body(t.level.tints[r.tint]);
  if (r.kind === 'fondo') return k.back(t.gymImage.backs[r.texture], t.gymImage.tones[r.tone]);
  if (r.kind === 'figura') return k.figure(t.gymImage.tones[r.tone]);
  return k.badge(titleOf(r.level, t, sex) ?? '');
}
