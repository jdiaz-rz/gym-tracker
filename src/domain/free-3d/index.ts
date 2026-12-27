// Qué dibujo usa cada variante con peso libre. Un ejercicio nuevo es una pose en función del recorrido (0 a 1).
import type { Machine3D, PartTip } from '../machine-3d/types';
import * as arms from './arms';
import * as back from './back';
import * as body from './bodyweight';
import * as chest from './chest';
import * as deadlifts from './deadlifts';
import * as holds from './holds';
import * as legs from './legs';
import * as shoulders from './shoulders';
import * as triceps from './triceps';

const MODELS: Record<string, Machine3D> = {
  'press-banca.barra': chest.benchPress,
  'press-banca.mancuernas': chest.dumbbellPress,
  'press-inclinado.barra': chest.inclinePress,
  'press-inclinado.mancuernas': chest.inclineDumbbellPress,
  'press-declinado.barra': chest.declinePress,
  'aperturas.mancuernas': chest.dumbbellFly,
  'flexiones.corporal': body.pushUp,

  'press-militar.barra': shoulders.barbellOverhead,
  'press-militar.mancuernas': shoulders.dumbbellOverhead,
  'elevaciones-laterales.mancuernas': shoulders.lateralRaise,
  'elevaciones-frontales.mancuernas': shoulders.frontRaise,
  'elevaciones-frontales.disco': shoulders.plateRaise,
  'pajaros.mancuernas': shoulders.rearFly,

  'fondos.corporal': triceps.dip,
  'press-banca-cerrado.barra': chest.closeGripPress,
  'extension-sobre-cabeza.mancuerna': triceps.dumbbellExtension,
  'extension-sobre-cabeza.barra-ez': triceps.ezExtension,
  'press-frances.barra-ez': triceps.ezSkull,
  'press-frances.mancuernas': triceps.dumbbellSkull,
  'patada-triceps.mancuerna': triceps.kickback,

  'curl-barra.barra': arms.barbellCurl,
  'curl-barra.barra-ez': arms.ezCurl,
  'curl-martillo.mancuernas': arms.hammerCurl,
  'curl-mancuernas.de-pie': arms.dumbbellCurl,
  'curl-mancuernas.inclinado': arms.inclineCurl,
  'curl-predicador.barra-ez': arms.ezPreacher,
  'curl-predicador.mancuerna': arms.dumbbellPreacher,

  'dominadas.corporal': back.pullUp,
  'remo-barra.barra': back.barbellRow,
  'remo-mancuerna.mancuerna': back.dumbbellRow,
  'remo-t.landmine': back.landmineRow,
  'pull-over.mancuerna': back.pullover,
  'encogimientos.barra': back.barbellShrug,
  'encogimientos.mancuernas': back.dumbbellShrug,

  'peso-muerto.barra': deadlifts.deadlift,
  'peso-muerto-rumano.barra': deadlifts.romanianDeadlift,
  'peso-muerto-rumano.mancuernas': deadlifts.dumbbellRomanian,
  'peso-muerto-piernas-rigidas.barra': deadlifts.stiffDeadlift,
  'peso-muerto-piernas-rigidas.mancuernas': deadlifts.dumbbellStiff,
  'peso-muerto-sumo.barra': deadlifts.sumoDeadlift,
  'peso-muerto-sumo.mancuerna': deadlifts.dumbbellSumo,

  'sentadilla.barra': legs.barbellSquat,
  'sentadilla.goblet': legs.gobletSquat,
  'zancadas.barra': legs.barbellLunge,
  'zancadas.mancuernas': legs.dumbbellLunge,
  'sentadilla-bulgara.mancuernas': legs.bulgarianSquat,
  'hip-thrust.barra': legs.hipThrust,

  'curl-abdomen.suelo': body.crunch,
  'elevacion-piernas.colgado': body.hangingRaise,
  'elevacion-piernas.paralelas': body.parallelRaise,

  'plancha.suelo': holds.plank,
  'plancha-lateral.suelo': holds.sidePlank,
  'hollow-hold.suelo': holds.hollowHold,
  'colgarse-barra.colgado': holds.deadHang,
  'sentadilla-pared.pared': holds.wallSit,
  'paseo-granjero.mancuernas': holds.farmerWalk,
};

/** Cuántas mancuernas se usan y cómo se llevan. */
function dumbbellTip({ person }: Machine3D): PartTip {
  const held = person!.held.filter(({ pieces }) => pieces.some((p) => p.part === 'mancuernas'));
  if (held.length === 2) return 'mancuernas-par';
  return held[0].by === 'both' ? 'mancuerna-dos-manos' : 'mancuerna-un-lado';
}

export const FREE_MODELS: Record<string, Machine3D> = Object.fromEntries(
  Object.entries(MODELS).map(([id, model]) => [
    id,
    model.parts.includes('mancuernas') ? { ...model, tips: { ...model.tips, mancuernas: dumbbellTip(model) } } : model,
  ]),
);
