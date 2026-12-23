// Arma src/domain/rank-tables.ts: la fuerza de gente de gimnasio por sexo y peso corporal, que usan los rangos.
// Fuente: FitnessVolt (CC BY 4.0), que la toma de Symmetric Strength. Se corre a mano: node scripts/build-rank-tables.mjs
import { writeFileSync } from 'node:fs';

const API = 'https://fitnessvolt.com/wp-json/rpe-training/v1/public/standards/';
const LIFTS = {
  banca: 'bench-press',
  inclinado: 'incline-bench-press',
  militar: 'overhead-press',
  remo: 'pendlay-row',
  dominadas: 'pull-up',
  fondos: 'dip',
  sentadilla: 'squat',
  muerto: 'deadlift',
  sumo: 'sumo-deadlift',
};
const SEXES = { hombre: 'male', mujer: 'female' };
/** Peso que representa a la última clase, que no tiene tope ("120+kg", "84+kg"). */
const HEAVIEST = { hombre: 140, mujer: 100 };
const POINTS = ['p10', 'p25', 'p50', 'p75', 'p90', 'p99'];

const jobs = Object.keys(LIFTS).flatMap((lift) => Object.keys(SEXES).map((sex) => ({ lift, sex })));
const done = {};
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let job; (job = jobs.shift());) {
      const res = await fetch(`${API}${LIFTS[job.lift]}?sex=${SEXES[job.sex]}&unit=kg`);
      if (!res.ok) throw new Error(`${job.lift} ${job.sex}: ${res.status}`);
      const { gym } = await res.json();
      (done[job.lift] ??= {})[job.sex] = gym.weight_classes.map((w) => [
        w.weight_class.includes('+') ? HEAVIEST[job.sex] : parseInt(w.weight_class, 10),
        ...POINTS.map((p) => w.percentiles[p]),
      ]);
    }
  }),
);

const body = Object.keys(LIFTS)
  .map(
    (lift) =>
      `  ${lift}: {\n${Object.keys(SEXES)
        .map((s) => `    ${s}: [\n${done[lift][s].map((r) => `      [${r.join(', ')}],`).join('\n')}\n    ],`)
        .join('\n')}\n  },`,
  )
  .join('\n');
writeFileSync(
  'src/domain/rank-tables.ts',
  `// Lo escribe scripts/build-rank-tables.mjs; no se edita a mano.
// Datos: FitnessVolt (https://fitnessvolt.com/strength-standards/), CC BY 4.0.
// Cada fila: peso corporal y los kilos para 1 repetición que superan a 10, 25, 50, 75, 90 y 99 de cada 100.
export const RANK_TABLES = {
${body}
} as const satisfies Record<string, Record<'hombre' | 'mujer', readonly (readonly number[])[]>>;
`,
);
