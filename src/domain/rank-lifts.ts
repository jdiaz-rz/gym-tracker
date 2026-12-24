// Qué variantes dan rango y contra qué se comparan. Manda el peso libre: en máquinas y poleas la carga cambia con la
// marca, así que solo cuentan en un músculo que no tenga series con peso libre.
import type { Muscle } from './anatomy';
import { RANK_TABLES } from './rank-tables';

export type RankBase = keyof typeof RANK_TABLES;

/**
 * `base`: la tabla con que se compara. `ratio`: cuánto de esa carga se levanta aquí (con par de mancuernas, en cada
 * mano). `source`: con datos propios, estimado a partir de otro con barra, o en máquina o polea (también estimado).
 */
export type RankLift = { base: RankBase; ratio: number; source: 'real' | 'estimado' | 'maquina' };

const real = (base: RankBase): RankLift => ({ base, ratio: 1, source: 'real' });
const about = (base: RankBase, ratio: number): RankLift => ({ base, ratio, source: 'estimado' });
const machine = (base: RankBase, ratio: number): RankLift => ({ base, ratio, source: 'maquina' });

/**
 * De dónde salen las relaciones:
 * - Press con mancuernas: 17 % menos en total que con barra (Saeterbakken y otros, 2011).
 * - Militar con mancuernas: 7 % menos que con barra (Saeterbakken y Fimland, 2013).
 * - Curl con barra, martillo y extensión sobre la cabeza: 0,45, 0,41 y 0,32 del press de banca (Wong y otros, 2013).
 * - Press en máquina Smith: 3 % menos que con barra (el mismo estudio de 2011).
 * - Las demás, y todas las otras máquinas, son estimaciones propias, sin estudio detrás: si aparece un dato mejor, se cambia aquí.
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

  // Máquinas y poleas, con el peso como lo marca el equipo. Las asistidas no: ahí el peso es ayuda.
  'press-banca.smith': machine('banca', 0.97),
  'press-banca.maquina': machine('banca', 1.1),
  'press-pecho-sentado.maquina': machine('banca', 1.1),
  'press-inclinado.smith': machine('inclinado', 0.97),
  'press-inclinado.maquina': machine('inclinado', 1.1),
  'press-declinado.maquina': machine('banca', 1.15),
  'peck-deck.maquina': machine('banca', 0.85),
  'aperturas.polea': machine('banca', 0.25),
  'cruce-polea.alta': machine('banca', 0.28),
  'cruce-polea.baja': machine('banca', 0.22),

  'press-militar.smith': machine('militar', 1),
  'press-militar.maquina': machine('militar', 1.2),
  'elevaciones-frontales.polea': machine('militar', 0.25),
  'elevaciones-laterales.polea': machine('militar', 0.2),
  'elevaciones-laterales.maquina': machine('militar', 0.8),
  'face-pull.polea': machine('militar', 0.6),
  'pajaros.polea': machine('militar', 0.18),
  'pajaros.maquina': machine('militar', 0.95),

  'press-banca-cerrado.smith': machine('banca', 0.87),
  'fondos.maquina': machine('banca', 1.2),
  'extension-triceps-polea.cuerda': machine('banca', 0.4),
  'extension-triceps-polea.barra-recta': machine('banca', 0.5),
  'extension-triceps-polea.barra-v': machine('banca', 0.5),
  'patada-burro-sobre-cabeza.polea': machine('banca', 0.4),
  'extension-sobre-cabeza.polea': machine('banca', 0.38),
  'extension-sobre-cabeza.maquina': machine('banca', 0.45),
  'patada-triceps.polea': machine('banca', 0.14),

  'curl-martillo.polea': machine('banca', 0.45),
  'curl-polea.polea': machine('banca', 0.45),
  'curl-predicador.maquina': machine('banca', 0.42),
  'curl-predicador.polea': machine('banca', 0.38),

  'jalon-pecho.ancho': machine('dominadas', 0.8),
  'jalon-pecho.neutro': machine('dominadas', 0.82),
  'jalon-pecho.maquina': machine('dominadas', 0.85),
  'pull-over.polea': machine('banca', 0.45),
  'pull-over.maquina': machine('banca', 0.7),
  'remo-t.maquina': machine('remo', 0.9),
  'remo-maquina.maquina': machine('remo', 1),
  'remo-sentado-polea.v': machine('remo', 1),
  'remo-sentado-polea.ancho': machine('remo', 0.9),
  'encogimientos.maquina': machine('muerto', 0.8),
  'extension-lumbar.maquina': machine('muerto', 0.65),
  'extension-lumbar.discos': machine('muerto', 0.2),

  'curl-femoral-sentado.maquina': machine('sentadilla', 0.55),
  'curl-femoral-tumbado.maquina': machine('sentadilla', 0.42),
  'sentadilla.smith': machine('sentadilla', 1),
  'sentadilla-hack.maquina': machine('sentadilla', 1.1),
  'extension-cuadriceps.maquina': machine('sentadilla', 0.75),
  'prensa.45': machine('sentadilla', 2.1),
  'prensa.horizontal': machine('sentadilla', 1.4),
  'zancadas.smith': machine('sentadilla', 0.5),
  'sentadilla-bulgara.smith': machine('sentadilla', 0.5),
  'hip-thrust.maquina': machine('sentadilla', 1.3),
  'hip-thrust.smith': machine('sentadilla', 1.2),
  // Ajustadas a lo que se ve en un gimnasio con Technogym de 80 kg: la mayoría hace 50 kg y pocos la llenan.
  'abductor.maquina': machine('sentadilla', 0.7),
  'aductor.maquina': machine('sentadilla', 0.7),

  'curl-abdomen.maquina': machine('sentadilla', 0.55),
  'curl-abdomen.polea': machine('sentadilla', 0.45),
};

/** Músculos que solo dan rango con máquina o polea: no hay ejercicio con peso libre que recomendarles. */
export const MACHINE_ONLY: readonly Muscle[] = ['abdomen', 'abductores', 'aductores'];

/**
 * Músculos pequeños que toman el rango de uno más grande: casi no se trabajan aparte, y los ejercicios de ese otro
 * también los cargan.
 */
const JOINED: Partial<Record<Muscle, Muscle>> = {
  antebrazo: 'biceps',
  pantorrilla: 'cuadriceps',
  oblicuos: 'abdomen',
};

/** El músculo del que sale el rango de este: él mismo, o el grande al que va unido. */
export const rankSource = (muscle: Muscle): Muscle => JOINED[muscle] ?? muscle;
