// Qué variantes dan rango y contra qué se comparan. Solo peso libre: en máquinas y poleas la carga cambia con la
// marca y no se puede comparar entre personas.
import type { Muscle } from './anatomy';
import { RANK_TABLES } from './rank-tables';

export type RankBase = keyof typeof RANK_TABLES;

/**
 * `base`: la tabla con que se compara. `ratio`: cuánto de esa carga se levanta aquí (con par de mancuernas, en cada
 * mano). `estimated`: no hay datos de ese ejercicio y la relación es una estimación.
 */
export type RankLift = { base: RankBase; ratio: number; estimated: boolean };

const real = (base: RankBase): RankLift => ({ base, ratio: 1, estimated: false });
const about = (base: RankBase, ratio: number): RankLift => ({ base, ratio, estimated: true });

/**
 * De dónde salen las relaciones:
 * - Press con mancuernas: 17 % menos en total que con barra (Saeterbakken y otros, 2011).
 * - Militar con mancuernas: 7 % menos que con barra (Saeterbakken y Fimland, 2013).
 * - Curl con barra, martillo y extensión sobre la cabeza: 0,45, 0,41 y 0,32 del press de banca (Wong y otros, 2013).
 * - Las demás son estimaciones propias, sin estudio detrás: si aparece un dato mejor, se cambia aquí.
 */
export const RANK_LIFTS: Record<string, RankLift> = {
  'press-banca.barra': real('banca'),
  'press-banca.mancuernas': about('banca', 0.415),
  'press-inclinado.barra': real('inclinado'),
  'press-inclinado.mancuernas': about('inclinado', 0.415),
  'press-declinado.barra': about('banca', 1),
  'aperturas.mancuernas': about('banca', 0.24),

  'press-militar.barra': real('militar'),
  'press-militar.mancuernas': about('militar', 0.465),
  'elevaciones-frontales.mancuernas': about('militar', 0.2),
  'elevaciones-laterales.mancuernas': about('militar', 0.24),
  'pajaros.mancuernas': about('militar', 0.22),

  'fondos.corporal': real('fondos'),
  'press-banca-cerrado.barra': about('banca', 0.9),
  'extension-sobre-cabeza.mancuerna': about('banca', 0.32),
  'extension-sobre-cabeza.barra-ez': about('banca', 0.36),
  'press-frances.barra-ez': about('banca', 0.4),
  'press-frances.mancuernas': about('banca', 0.17),
  'patada-triceps.mancuerna': about('banca', 0.13),

  'curl-barra.barra': about('banca', 0.45),
  'curl-barra.barra-ez': about('banca', 0.45),
  'curl-martillo.mancuernas': about('banca', 0.205),
  'curl-mancuernas.de-pie': about('banca', 0.2),
  'curl-mancuernas.inclinado': about('banca', 0.17),
  'curl-predicador.barra-ez': about('banca', 0.4),
  'curl-predicador.mancuerna': about('banca', 0.18),

  'dominadas.corporal': real('dominadas'),
  'remo-mancuerna.mancuerna': about('remo', 0.52),
  'pull-over.mancuerna': about('banca', 0.36),
  'remo-barra.barra': real('remo'),
  'remo-t.landmine': about('remo', 0.85),
  'encogimientos.barra': about('muerto', 0.8),
  'encogimientos.mancuernas': about('muerto', 0.33),

  'peso-muerto.barra': real('muerto'),
  'peso-muerto-rumano.barra': about('muerto', 0.75),
  'peso-muerto-rumano.mancuernas': about('muerto', 0.3),
  'peso-muerto-piernas-rigidas.barra': about('muerto', 0.7),
  'peso-muerto-piernas-rigidas.mancuernas': about('muerto', 0.28),

  'sentadilla.barra': real('sentadilla'),
  'sentadilla.goblet': about('sentadilla', 0.38),
  'zancadas.barra': about('sentadilla', 0.5),
  'zancadas.mancuernas': about('sentadilla', 0.2),
  'sentadilla-bulgara.mancuernas': about('sentadilla', 0.22),
  'peso-muerto-sumo.barra': real('sumo'),
  'peso-muerto-sumo.mancuerna': about('sumo', 0.42),
  'hip-thrust.barra': about('sentadilla', 1.2),
};

/**
 * Músculos pequeños que toman el rango de uno más grande: solo se trabajan aparte con máquina, polea o el propio
 * cuerpo, y los ejercicios grandes de ese otro también los cargan.
 */
const JOINED: Partial<Record<Muscle, Muscle>> = {
  antebrazo: 'biceps',
  abductores: 'gluteo',
  aductores: 'cuadriceps',
  pantorrilla: 'cuadriceps',
  abdomen: 'lumbar',
  oblicuos: 'lumbar',
};

/** El músculo del que sale el rango de este: él mismo, o el grande al que va unido. */
export const rankSource = (muscle: Muscle): Muscle => JOINED[muscle] ?? muscle;
