// Cómo se llama el agarre de un ejercicio. Sale de la postura del dibujo, así que siempre dicen lo mismo.
import { BUILDS, solve } from '../figure-3d/rig';
import { length, sub } from '../figure-3d/space';
import type { Person } from './types';

export type Grip = 'prono' | 'supino' | 'neutro' | 'semiprono' | 'semisupino' | 'neutro-supino';

/** Donde las manos solo sostienen el cuerpo o abrazan el peso: ahí el nombre del agarre no dice nada. */
const NO_GRIP = [
  'prensa.',
  'sentadilla-hack.',
  'sentadilla.goblet',
  'extension-cuadriceps.',
  'curl-femoral-',
  'abductor.',
  'aductor.',
  'pantorrilla-',
  'hip-thrust.',
  'extension-lumbar.',
  'curl-abdomen.',
  'elevacion-piernas.paralelas',
  'lenador-polea.',
  'flexiones.',
  'elevaciones-laterales.maquina',
  'extension-sobre-cabeza.mancuerna',
  'pull-over.mancuerna',
];

/** La única mano que trabaja (0 la izquierda, 1 la derecha), o null si son las dos. */
export function workingHand({ pose }: Person): 0 | 1 | null {
  const [from, to] = [0, 1].map((k) => solve(pose(k), BUILDS.hombre).grips);
  const [left, right] = ([0, 1] as const).map((i) => length(sub(to[i].at, from[i].at)) > 0.05);
  if (left === right) return null;
  return left ? 0 : 1;
}

/** El agarre y si es de una sola mano, o null si el ejercicio no tiene uno que valga la pena nombrar. */
export function gripOf(variantId: string, person: Person): { grip: Grip; oneHand: boolean } | null {
  if (person.openHands || NO_GRIP.some((id) => variantId.startsWith(id))) return null;
  const only = workingHand(person);
  // Pulgares hacia adentro, prono; hacia afuera, supino; si no, las palmas se miran.
  const [start, end] = [0, 1].map((k): 'prono' | 'supino' | 'neutro' => {
    const { along } = solve(person.pose(k), BUILDS.hombre).grips[only ?? 0];
    const outward = ((only === 1 ? -1 : 1) * along[2]) / length(along);
    return outward > 0.6 ? 'supino' : outward < -0.6 ? 'prono' : 'neutro';
  });
  const oneHand = only !== null;
  if (start === 'neutro' && end === 'supino') return { grip: 'neutro-supino', oneHand };
  // La barra EZ tiene curvas que dejan las manos un poco inclinadas.
  if (variantId.endsWith('.barra-ez') && end !== 'neutro') return { grip: `semi${end}`, oneHand };
  return { grip: end, oneHand };
}
