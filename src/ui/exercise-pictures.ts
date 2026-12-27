// Lo escribe `scripts/exercise-pictures/make.mjs`: no se edita a mano.
// La figura pequeña de cada ejercicio, una por cuerpo.
import type { Sex } from '@/domain/profile';

export const EXERCISE_PICTURES: Record<string, Record<Sex, number>> = {
  'prensa.45': {
    hombre: require('../../assets/exercises/prensa_45_h.webp'),
    mujer: require('../../assets/exercises/prensa_45_m.webp'),
  },
  'prensa.horizontal': {
    hombre: require('../../assets/exercises/prensa_horizontal_h.webp'),
    mujer: require('../../assets/exercises/prensa_horizontal_m.webp'),
  },
  'sentadilla-hack.maquina': {
    hombre: require('../../assets/exercises/sentadilla-hack_maquina_h.webp'),
    mujer: require('../../assets/exercises/sentadilla-hack_maquina_m.webp'),
  },
  'extension-triceps-polea.cuerda': {
    hombre: require('../../assets/exercises/extension-triceps-polea_cuerda_h.webp'),
    mujer: require('../../assets/exercises/extension-triceps-polea_cuerda_m.webp'),
  },
  'extension-triceps-polea.barra-recta': {
    hombre: require('../../assets/exercises/extension-triceps-polea_barra-recta_h.webp'),
    mujer: require('../../assets/exercises/extension-triceps-polea_barra-recta_m.webp'),
  },
  'extension-triceps-polea.barra-v': {
    hombre: require('../../assets/exercises/extension-triceps-polea_barra-v_h.webp'),
    mujer: require('../../assets/exercises/extension-triceps-polea_barra-v_m.webp'),
  },
  'patada-burro-sobre-cabeza.polea': {
    hombre: require('../../assets/exercises/patada-burro-sobre-cabeza_polea_h.webp'),
    mujer: require('../../assets/exercises/patada-burro-sobre-cabeza_polea_m.webp'),
  },
  'extension-sobre-cabeza.polea': {
    hombre: require('../../assets/exercises/extension-sobre-cabeza_polea_h.webp'),
    mujer: require('../../assets/exercises/extension-sobre-cabeza_polea_m.webp'),
  },
  'patada-triceps.polea': {
    hombre: require('../../assets/exercises/patada-triceps_polea_h.webp'),
    mujer: require('../../assets/exercises/patada-triceps_polea_m.webp'),
  },
  'curl-martillo.polea': {
    hombre: require('../../assets/exercises/curl-martillo_polea_h.webp'),
    mujer: require('../../assets/exercises/curl-martillo_polea_m.webp'),
  },
  'curl-polea.polea': {
    hombre: require('../../assets/exercises/curl-polea_polea_h.webp'),
    mujer: require('../../assets/exercises/curl-polea_polea_m.webp'),
  },
  'pull-over.polea': {
    hombre: require('../../assets/exercises/pull-over_polea_h.webp'),
    mujer: require('../../assets/exercises/pull-over_polea_m.webp'),
  },
  'elevaciones-laterales.polea': {
    hombre: require('../../assets/exercises/elevaciones-laterales_polea_h.webp'),
    mujer: require('../../assets/exercises/elevaciones-laterales_polea_m.webp'),
  },
  'elevaciones-frontales.polea': {
    hombre: require('../../assets/exercises/elevaciones-frontales_polea_h.webp'),
    mujer: require('../../assets/exercises/elevaciones-frontales_polea_m.webp'),
  },
  'face-pull.polea': {
    hombre: require('../../assets/exercises/face-pull_polea_h.webp'),
    mujer: require('../../assets/exercises/face-pull_polea_m.webp'),
  },
  'pajaros.polea': {
    hombre: require('../../assets/exercises/pajaros_polea_h.webp'),
    mujer: require('../../assets/exercises/pajaros_polea_m.webp'),
  },
  'curl-abdomen.polea': {
    hombre: require('../../assets/exercises/curl-abdomen_polea_h.webp'),
    mujer: require('../../assets/exercises/curl-abdomen_polea_m.webp'),
  },
  'lenador-polea.polea': {
    hombre: require('../../assets/exercises/lenador-polea_polea_h.webp'),
    mujer: require('../../assets/exercises/lenador-polea_polea_m.webp'),
  },
  'cruce-polea.alta': {
    hombre: require('../../assets/exercises/cruce-polea_alta_h.webp'),
    mujer: require('../../assets/exercises/cruce-polea_alta_m.webp'),
  },
  'cruce-polea.baja': {
    hombre: require('../../assets/exercises/cruce-polea_baja_h.webp'),
    mujer: require('../../assets/exercises/cruce-polea_baja_m.webp'),
  },
  'aperturas.polea': {
    hombre: require('../../assets/exercises/aperturas_polea_h.webp'),
    mujer: require('../../assets/exercises/aperturas_polea_m.webp'),
  },
  'jalon-pecho.ancho': {
    hombre: require('../../assets/exercises/jalon-pecho_ancho_h.webp'),
    mujer: require('../../assets/exercises/jalon-pecho_ancho_m.webp'),
  },
  'jalon-pecho.neutro': {
    hombre: require('../../assets/exercises/jalon-pecho_neutro_h.webp'),
    mujer: require('../../assets/exercises/jalon-pecho_neutro_m.webp'),
  },
  'remo-sentado-polea.v': {
    hombre: require('../../assets/exercises/remo-sentado-polea_v_h.webp'),
    mujer: require('../../assets/exercises/remo-sentado-polea_v_m.webp'),
  },
  'remo-sentado-polea.ancho': {
    hombre: require('../../assets/exercises/remo-sentado-polea_ancho_h.webp'),
    mujer: require('../../assets/exercises/remo-sentado-polea_ancho_m.webp'),
  },
  'press-pecho-sentado.maquina': {
    hombre: require('../../assets/exercises/press-pecho-sentado_maquina_h.webp'),
    mujer: require('../../assets/exercises/press-pecho-sentado_maquina_m.webp'),
  },
  'press-banca.maquina': {
    hombre: require('../../assets/exercises/press-banca_maquina_h.webp'),
    mujer: require('../../assets/exercises/press-banca_maquina_m.webp'),
  },
  'press-inclinado.maquina': {
    hombre: require('../../assets/exercises/press-inclinado_maquina_h.webp'),
    mujer: require('../../assets/exercises/press-inclinado_maquina_m.webp'),
  },
  'press-declinado.maquina': {
    hombre: require('../../assets/exercises/press-declinado_maquina_h.webp'),
    mujer: require('../../assets/exercises/press-declinado_maquina_m.webp'),
  },
  'press-militar.maquina': {
    hombre: require('../../assets/exercises/press-militar_maquina_h.webp'),
    mujer: require('../../assets/exercises/press-militar_maquina_m.webp'),
  },
  'press-banca.smith': {
    hombre: require('../../assets/exercises/press-banca_smith_h.webp'),
    mujer: require('../../assets/exercises/press-banca_smith_m.webp'),
  },
  'press-banca-cerrado.smith': {
    hombre: require('../../assets/exercises/press-banca-cerrado_smith_h.webp'),
    mujer: require('../../assets/exercises/press-banca-cerrado_smith_m.webp'),
  },
  'press-inclinado.smith': {
    hombre: require('../../assets/exercises/press-inclinado_smith_h.webp'),
    mujer: require('../../assets/exercises/press-inclinado_smith_m.webp'),
  },
  'press-militar.smith': {
    hombre: require('../../assets/exercises/press-militar_smith_h.webp'),
    mujer: require('../../assets/exercises/press-militar_smith_m.webp'),
  },
  'hip-thrust.smith': {
    hombre: require('../../assets/exercises/hip-thrust_smith_h.webp'),
    mujer: require('../../assets/exercises/hip-thrust_smith_m.webp'),
  },
  'sentadilla.smith': {
    hombre: require('../../assets/exercises/sentadilla_smith_h.webp'),
    mujer: require('../../assets/exercises/sentadilla_smith_m.webp'),
  },
  'zancadas.smith': {
    hombre: require('../../assets/exercises/zancadas_smith_h.webp'),
    mujer: require('../../assets/exercises/zancadas_smith_m.webp'),
  },
  'sentadilla-bulgara.smith': {
    hombre: require('../../assets/exercises/sentadilla-bulgara_smith_h.webp'),
    mujer: require('../../assets/exercises/sentadilla-bulgara_smith_m.webp'),
  },
  'pantorrilla-pie.smith': {
    hombre: require('../../assets/exercises/pantorrilla-pie_smith_h.webp'),
    mujer: require('../../assets/exercises/pantorrilla-pie_smith_m.webp'),
  },
  'extension-cuadriceps.maquina': {
    hombre: require('../../assets/exercises/extension-cuadriceps_maquina_h.webp'),
    mujer: require('../../assets/exercises/extension-cuadriceps_maquina_m.webp'),
  },
  'curl-femoral-sentado.maquina': {
    hombre: require('../../assets/exercises/curl-femoral-sentado_maquina_h.webp'),
    mujer: require('../../assets/exercises/curl-femoral-sentado_maquina_m.webp'),
  },
  'curl-femoral-tumbado.maquina': {
    hombre: require('../../assets/exercises/curl-femoral-tumbado_maquina_h.webp'),
    mujer: require('../../assets/exercises/curl-femoral-tumbado_maquina_m.webp'),
  },
  'peck-deck.maquina': {
    hombre: require('../../assets/exercises/peck-deck_maquina_h.webp'),
    mujer: require('../../assets/exercises/peck-deck_maquina_m.webp'),
  },
  'pajaros.maquina': {
    hombre: require('../../assets/exercises/pajaros_maquina_h.webp'),
    mujer: require('../../assets/exercises/pajaros_maquina_m.webp'),
  },
  'abductor.maquina': {
    hombre: require('../../assets/exercises/abductor_maquina_h.webp'),
    mujer: require('../../assets/exercises/abductor_maquina_m.webp'),
  },
  'aductor.maquina': {
    hombre: require('../../assets/exercises/aductor_maquina_h.webp'),
    mujer: require('../../assets/exercises/aductor_maquina_m.webp'),
  },
  'extension-lumbar.maquina': {
    hombre: require('../../assets/exercises/extension-lumbar_maquina_h.webp'),
    mujer: require('../../assets/exercises/extension-lumbar_maquina_m.webp'),
  },
  'curl-abdomen.maquina': {
    hombre: require('../../assets/exercises/curl-abdomen_maquina_h.webp'),
    mujer: require('../../assets/exercises/curl-abdomen_maquina_m.webp'),
  },
  'pull-over.maquina': {
    hombre: require('../../assets/exercises/pull-over_maquina_h.webp'),
    mujer: require('../../assets/exercises/pull-over_maquina_m.webp'),
  },
  'curl-predicador.maquina': {
    hombre: require('../../assets/exercises/curl-predicador_maquina_h.webp'),
    mujer: require('../../assets/exercises/curl-predicador_maquina_m.webp'),
  },
  'curl-predicador.polea': {
    hombre: require('../../assets/exercises/curl-predicador_polea_h.webp'),
    mujer: require('../../assets/exercises/curl-predicador_polea_m.webp'),
  },
  'jalon-pecho.maquina': {
    hombre: require('../../assets/exercises/jalon-pecho_maquina_h.webp'),
    mujer: require('../../assets/exercises/jalon-pecho_maquina_m.webp'),
  },
  'remo-maquina.maquina': {
    hombre: require('../../assets/exercises/remo-maquina_maquina_h.webp'),
    mujer: require('../../assets/exercises/remo-maquina_maquina_m.webp'),
  },
  'fondos.maquina': {
    hombre: require('../../assets/exercises/fondos_maquina_h.webp'),
    mujer: require('../../assets/exercises/fondos_maquina_m.webp'),
  },
  'extension-sobre-cabeza.maquina': {
    hombre: require('../../assets/exercises/extension-sobre-cabeza_maquina_h.webp'),
    mujer: require('../../assets/exercises/extension-sobre-cabeza_maquina_m.webp'),
  },
  'elevaciones-laterales.maquina': {
    hombre: require('../../assets/exercises/elevaciones-laterales_maquina_h.webp'),
    mujer: require('../../assets/exercises/elevaciones-laterales_maquina_m.webp'),
  },
  'dominadas.asistida': {
    hombre: require('../../assets/exercises/dominadas_asistida_h.webp'),
    mujer: require('../../assets/exercises/dominadas_asistida_m.webp'),
  },
  'fondos.asistida': {
    hombre: require('../../assets/exercises/fondos_asistida_h.webp'),
    mujer: require('../../assets/exercises/fondos_asistida_m.webp'),
  },
  'pantorrilla-pie.maquina': {
    hombre: require('../../assets/exercises/pantorrilla-pie_maquina_h.webp'),
    mujer: require('../../assets/exercises/pantorrilla-pie_maquina_m.webp'),
  },
  'pantorrilla-sentado.maquina': {
    hombre: require('../../assets/exercises/pantorrilla-sentado_maquina_h.webp'),
    mujer: require('../../assets/exercises/pantorrilla-sentado_maquina_m.webp'),
  },
  'hip-thrust.maquina': {
    hombre: require('../../assets/exercises/hip-thrust_maquina_h.webp'),
    mujer: require('../../assets/exercises/hip-thrust_maquina_m.webp'),
  },
  'extension-lumbar.discos': {
    hombre: require('../../assets/exercises/extension-lumbar_discos_h.webp'),
    mujer: require('../../assets/exercises/extension-lumbar_discos_m.webp'),
  },
  'encogimientos.maquina': {
    hombre: require('../../assets/exercises/encogimientos_maquina_h.webp'),
    mujer: require('../../assets/exercises/encogimientos_maquina_m.webp'),
  },
  'remo-t.maquina': {
    hombre: require('../../assets/exercises/remo-t_maquina_h.webp'),
    mujer: require('../../assets/exercises/remo-t_maquina_m.webp'),
  },
  'press-banca.barra': {
    hombre: require('../../assets/exercises/press-banca_barra_h.webp'),
    mujer: require('../../assets/exercises/press-banca_barra_m.webp'),
  },
  'press-banca.mancuernas': {
    hombre: require('../../assets/exercises/press-banca_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/press-banca_mancuernas_m.webp'),
  },
  'press-inclinado.barra': {
    hombre: require('../../assets/exercises/press-inclinado_barra_h.webp'),
    mujer: require('../../assets/exercises/press-inclinado_barra_m.webp'),
  },
  'press-inclinado.mancuernas': {
    hombre: require('../../assets/exercises/press-inclinado_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/press-inclinado_mancuernas_m.webp'),
  },
  'press-declinado.barra': {
    hombre: require('../../assets/exercises/press-declinado_barra_h.webp'),
    mujer: require('../../assets/exercises/press-declinado_barra_m.webp'),
  },
  'aperturas.mancuernas': {
    hombre: require('../../assets/exercises/aperturas_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/aperturas_mancuernas_m.webp'),
  },
  'flexiones.corporal': {
    hombre: require('../../assets/exercises/flexiones_corporal_h.webp'),
    mujer: require('../../assets/exercises/flexiones_corporal_m.webp'),
  },
  'press-militar.barra': {
    hombre: require('../../assets/exercises/press-militar_barra_h.webp'),
    mujer: require('../../assets/exercises/press-militar_barra_m.webp'),
  },
  'press-militar.mancuernas': {
    hombre: require('../../assets/exercises/press-militar_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/press-militar_mancuernas_m.webp'),
  },
  'elevaciones-laterales.mancuernas': {
    hombre: require('../../assets/exercises/elevaciones-laterales_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/elevaciones-laterales_mancuernas_m.webp'),
  },
  'elevaciones-frontales.mancuernas': {
    hombre: require('../../assets/exercises/elevaciones-frontales_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/elevaciones-frontales_mancuernas_m.webp'),
  },
  'elevaciones-frontales.disco': {
    hombre: require('../../assets/exercises/elevaciones-frontales_disco_h.webp'),
    mujer: require('../../assets/exercises/elevaciones-frontales_disco_m.webp'),
  },
  'pajaros.mancuernas': {
    hombre: require('../../assets/exercises/pajaros_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/pajaros_mancuernas_m.webp'),
  },
  'fondos.corporal': {
    hombre: require('../../assets/exercises/fondos_corporal_h.webp'),
    mujer: require('../../assets/exercises/fondos_corporal_m.webp'),
  },
  'press-banca-cerrado.barra': {
    hombre: require('../../assets/exercises/press-banca-cerrado_barra_h.webp'),
    mujer: require('../../assets/exercises/press-banca-cerrado_barra_m.webp'),
  },
  'extension-sobre-cabeza.mancuerna': {
    hombre: require('../../assets/exercises/extension-sobre-cabeza_mancuerna_h.webp'),
    mujer: require('../../assets/exercises/extension-sobre-cabeza_mancuerna_m.webp'),
  },
  'extension-sobre-cabeza.barra-ez': {
    hombre: require('../../assets/exercises/extension-sobre-cabeza_barra-ez_h.webp'),
    mujer: require('../../assets/exercises/extension-sobre-cabeza_barra-ez_m.webp'),
  },
  'press-frances.barra-ez': {
    hombre: require('../../assets/exercises/press-frances_barra-ez_h.webp'),
    mujer: require('../../assets/exercises/press-frances_barra-ez_m.webp'),
  },
  'press-frances.mancuernas': {
    hombre: require('../../assets/exercises/press-frances_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/press-frances_mancuernas_m.webp'),
  },
  'patada-triceps.mancuerna': {
    hombre: require('../../assets/exercises/patada-triceps_mancuerna_h.webp'),
    mujer: require('../../assets/exercises/patada-triceps_mancuerna_m.webp'),
  },
  'curl-barra.barra': {
    hombre: require('../../assets/exercises/curl-barra_barra_h.webp'),
    mujer: require('../../assets/exercises/curl-barra_barra_m.webp'),
  },
  'curl-barra.barra-ez': {
    hombre: require('../../assets/exercises/curl-barra_barra-ez_h.webp'),
    mujer: require('../../assets/exercises/curl-barra_barra-ez_m.webp'),
  },
  'curl-martillo.mancuernas': {
    hombre: require('../../assets/exercises/curl-martillo_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/curl-martillo_mancuernas_m.webp'),
  },
  'curl-mancuernas.de-pie': {
    hombre: require('../../assets/exercises/curl-mancuernas_de-pie_h.webp'),
    mujer: require('../../assets/exercises/curl-mancuernas_de-pie_m.webp'),
  },
  'curl-mancuernas.inclinado': {
    hombre: require('../../assets/exercises/curl-mancuernas_inclinado_h.webp'),
    mujer: require('../../assets/exercises/curl-mancuernas_inclinado_m.webp'),
  },
  'curl-predicador.barra-ez': {
    hombre: require('../../assets/exercises/curl-predicador_barra-ez_h.webp'),
    mujer: require('../../assets/exercises/curl-predicador_barra-ez_m.webp'),
  },
  'curl-predicador.mancuerna': {
    hombre: require('../../assets/exercises/curl-predicador_mancuerna_h.webp'),
    mujer: require('../../assets/exercises/curl-predicador_mancuerna_m.webp'),
  },
  'dominadas.corporal': {
    hombre: require('../../assets/exercises/dominadas_corporal_h.webp'),
    mujer: require('../../assets/exercises/dominadas_corporal_m.webp'),
  },
  'remo-barra.barra': {
    hombre: require('../../assets/exercises/remo-barra_barra_h.webp'),
    mujer: require('../../assets/exercises/remo-barra_barra_m.webp'),
  },
  'remo-mancuerna.mancuerna': {
    hombre: require('../../assets/exercises/remo-mancuerna_mancuerna_h.webp'),
    mujer: require('../../assets/exercises/remo-mancuerna_mancuerna_m.webp'),
  },
  'remo-t.landmine': {
    hombre: require('../../assets/exercises/remo-t_landmine_h.webp'),
    mujer: require('../../assets/exercises/remo-t_landmine_m.webp'),
  },
  'pull-over.mancuerna': {
    hombre: require('../../assets/exercises/pull-over_mancuerna_h.webp'),
    mujer: require('../../assets/exercises/pull-over_mancuerna_m.webp'),
  },
  'encogimientos.barra': {
    hombre: require('../../assets/exercises/encogimientos_barra_h.webp'),
    mujer: require('../../assets/exercises/encogimientos_barra_m.webp'),
  },
  'encogimientos.mancuernas': {
    hombre: require('../../assets/exercises/encogimientos_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/encogimientos_mancuernas_m.webp'),
  },
  'peso-muerto.barra': {
    hombre: require('../../assets/exercises/peso-muerto_barra_h.webp'),
    mujer: require('../../assets/exercises/peso-muerto_barra_m.webp'),
  },
  'peso-muerto-rumano.barra': {
    hombre: require('../../assets/exercises/peso-muerto-rumano_barra_h.webp'),
    mujer: require('../../assets/exercises/peso-muerto-rumano_barra_m.webp'),
  },
  'peso-muerto-rumano.mancuernas': {
    hombre: require('../../assets/exercises/peso-muerto-rumano_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/peso-muerto-rumano_mancuernas_m.webp'),
  },
  'peso-muerto-piernas-rigidas.barra': {
    hombre: require('../../assets/exercises/peso-muerto-piernas-rigidas_barra_h.webp'),
    mujer: require('../../assets/exercises/peso-muerto-piernas-rigidas_barra_m.webp'),
  },
  'peso-muerto-piernas-rigidas.mancuernas': {
    hombre: require('../../assets/exercises/peso-muerto-piernas-rigidas_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/peso-muerto-piernas-rigidas_mancuernas_m.webp'),
  },
  'peso-muerto-sumo.barra': {
    hombre: require('../../assets/exercises/peso-muerto-sumo_barra_h.webp'),
    mujer: require('../../assets/exercises/peso-muerto-sumo_barra_m.webp'),
  },
  'peso-muerto-sumo.mancuerna': {
    hombre: require('../../assets/exercises/peso-muerto-sumo_mancuerna_h.webp'),
    mujer: require('../../assets/exercises/peso-muerto-sumo_mancuerna_m.webp'),
  },
  'sentadilla.barra': {
    hombre: require('../../assets/exercises/sentadilla_barra_h.webp'),
    mujer: require('../../assets/exercises/sentadilla_barra_m.webp'),
  },
  'sentadilla.goblet': {
    hombre: require('../../assets/exercises/sentadilla_goblet_h.webp'),
    mujer: require('../../assets/exercises/sentadilla_goblet_m.webp'),
  },
  'zancadas.barra': {
    hombre: require('../../assets/exercises/zancadas_barra_h.webp'),
    mujer: require('../../assets/exercises/zancadas_barra_m.webp'),
  },
  'zancadas.mancuernas': {
    hombre: require('../../assets/exercises/zancadas_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/zancadas_mancuernas_m.webp'),
  },
  'sentadilla-bulgara.mancuernas': {
    hombre: require('../../assets/exercises/sentadilla-bulgara_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/sentadilla-bulgara_mancuernas_m.webp'),
  },
  'hip-thrust.barra': {
    hombre: require('../../assets/exercises/hip-thrust_barra_h.webp'),
    mujer: require('../../assets/exercises/hip-thrust_barra_m.webp'),
  },
  'curl-abdomen.suelo': {
    hombre: require('../../assets/exercises/curl-abdomen_suelo_h.webp'),
    mujer: require('../../assets/exercises/curl-abdomen_suelo_m.webp'),
  },
  'elevacion-piernas.colgado': {
    hombre: require('../../assets/exercises/elevacion-piernas_colgado_h.webp'),
    mujer: require('../../assets/exercises/elevacion-piernas_colgado_m.webp'),
  },
  'elevacion-piernas.paralelas': {
    hombre: require('../../assets/exercises/elevacion-piernas_paralelas_h.webp'),
    mujer: require('../../assets/exercises/elevacion-piernas_paralelas_m.webp'),
  },
  'plancha.suelo': {
    hombre: require('../../assets/exercises/plancha_suelo_h.webp'),
    mujer: require('../../assets/exercises/plancha_suelo_m.webp'),
  },
  'plancha-lateral.suelo': {
    hombre: require('../../assets/exercises/plancha-lateral_suelo_h.webp'),
    mujer: require('../../assets/exercises/plancha-lateral_suelo_m.webp'),
  },
  'hollow-hold.suelo': {
    hombre: require('../../assets/exercises/hollow-hold_suelo_h.webp'),
    mujer: require('../../assets/exercises/hollow-hold_suelo_m.webp'),
  },
  'colgarse-barra.colgado': {
    hombre: require('../../assets/exercises/colgarse-barra_colgado_h.webp'),
    mujer: require('../../assets/exercises/colgarse-barra_colgado_m.webp'),
  },
  'sentadilla-pared.pared': {
    hombre: require('../../assets/exercises/sentadilla-pared_pared_h.webp'),
    mujer: require('../../assets/exercises/sentadilla-pared_pared_m.webp'),
  },
  'paseo-granjero.mancuernas': {
    hombre: require('../../assets/exercises/paseo-granjero_mancuernas_h.webp'),
    mujer: require('../../assets/exercises/paseo-granjero_mancuernas_m.webp'),
  },
};
