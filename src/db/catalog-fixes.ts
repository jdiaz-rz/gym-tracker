// Arreglos del catálogo y de las rutinas que se pueden repetir sin daño. Se corren en las migraciones y
// otra vez después de importar una copia, que puede traer los datos de una versión vieja.
import type { SQLiteDatabase } from 'expo-sqlite';

import { defaultIncrement } from '@/domain/catalog';

import { CATALOG_SEED } from './catalog-seed';

/** Agrega lo que falte del catálogo de fábrica; lo que ya existe no se toca. */
export async function insertCatalogSeed(db: SQLiteDatabase) {
  const now = new Date().toISOString();
  for (const e of CATALOG_SEED) {
    await db.runAsync(
      `INSERT OR IGNORE INTO exercise (id, name, aliases, primary_muscle, secondary_muscles, kind, is_custom, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
      e.id,
      e.name,
      e.aliases.join('|'),
      e.primaryMuscle,
      e.secondaryMuscles.join('|'),
      e.kind,
      now,
    );
    for (const [i, v] of e.variants.entries()) {
      await db.runAsync(
        `INSERT OR IGNORE INTO variant (id, exercise_id, name, equipment, unit, increment, is_default, is_custom, sort_order, created_at)
         VALUES (?, ?, ?, ?, 'kg', ?, ?, 0, ?, ?)`,
        v.id,
        e.id,
        v.name,
        v.equipment,
        defaultIncrement(v.equipment, 'kg'),
        i === 0 ? 1 : 0,
        i,
        now,
      );
    }
  }
}

/** Migración 34: la medida de cada ejercicio, y los de fábrica que se miden por tiempo. */
export async function addTimedExercises(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`ALTER TABLE exercise ADD COLUMN timed INTEGER NOT NULL DEFAULT 0;`);
  await insertCatalogSeed(db);
  await markTimed(db);
}

/** Marca los de fábrica que se miden por tiempo (los recién agregados y los de una copia vieja); lo ya marcado no se toca. */
export async function markTimed(db: SQLiteDatabase): Promise<void> {
  for (const e of CATALOG_SEED.filter((x) => x.timed)) {
    const { changes } = await db.runAsync(`UPDATE exercise SET timed = 1 WHERE id = ? AND timed = 0`, e.id);
    if (!changes) continue;
    await db.runAsync(`UPDATE variant SET dumbbell_pair = 1 WHERE exercise_id = ? AND equipment = 'mancuernas'`, e.id);
  }
}

/**
 * Deja un solo ejercicio en cada puesto que juntaba varios. En cada rutina, los puestos con las mismas
 * opciones se reparten en orden de la semana: el primero se queda con la primera opción, el segundo con
 * la siguiente… (Arnold: miércoles hip thrust y sábado peso muerto rumano; lunes remo sentado y jueves
 * pull-over). El historial no cambia: las series siguen ligadas al mismo puesto y a su ejercicio.
 */
export async function splitMixedSlots(db: SQLiteDatabase): Promise<void> {
  const rows = await db.getAllAsync<{ routine_id: string; slot: string; exercise_id: string }>(
    `SELECT d.routine_id, se.id AS slot, o.exercise_id
     FROM scheduled_exercise se JOIN routine_day d ON d.id = se.routine_day_id
       JOIN scheduled_option o ON o.scheduled_exercise_id = se.id
     WHERE se.id IN (SELECT scheduled_exercise_id FROM scheduled_option GROUP BY scheduled_exercise_id HAVING COUNT(*) > 1)
     ORDER BY d.routine_id, d.weekday IS NULL, d.weekday, d.position, se.position, o.position`,
  );
  const slots = new Map<string, { routine: string; options: string[] }>();
  for (const r of rows) {
    const s = slots.get(r.slot) ?? { routine: r.routine_id, options: [] };
    s.options.push(r.exercise_id);
    slots.set(r.slot, s);
  }
  // Por rutina y grupo de opciones: el orden del primer puesto y cuántos van.
  const groups = new Map<string, { order: string[]; next: number }>();
  for (const [slot, s] of slots) {
    const key = `${s.routine}|${[...s.options].sort().join('|')}`;
    const g = groups.get(key) ?? { order: s.options, next: 0 };
    const keep = g.order[g.next % g.order.length];
    g.next += 1;
    groups.set(key, g);
    await db.runAsync(`DELETE FROM scheduled_option WHERE scheduled_exercise_id = ? AND exercise_id <> ?`, slot, keep);
    await db.runAsync(`UPDATE scheduled_option SET position = 0 WHERE scheduled_exercise_id = ?`, slot);
    await db.runAsync(`UPDATE scheduled_exercise SET option_mode = 'elegir' WHERE id = ?`, slot);
  }
}

/** Variantes que eran un agarre o una posición y pasaron a ser su propio ejercicio (migración 14). */
export const MOVED_VARIANTS: { variant: string; from: string; to: string }[] = [
  { variant: 'cruce-polea.baja', from: 'cruce-polea', to: 'cruce-polea-bajo' },
  { variant: 'jalon-pecho.neutro', from: 'jalon-pecho', to: 'jalon-pecho-neutro' },
  { variant: 'remo-sentado-polea.ancho', from: 'remo-sentado-polea', to: 'remo-sentado-polea-ancho' },
  { variant: 'pull-over.mancuerna', from: 'pull-over', to: 'pullover-mancuerna' },
  { variant: 'pull-over.maquina', from: 'pull-over', to: 'pullover-maquina' },
  { variant: 'pajaros.maquina', from: 'pajaros', to: 'aperturas-invertidas-maquina' },
  {
    variant: 'extension-triceps-polea.barra-recta',
    from: 'extension-triceps-polea',
    to: 'extension-triceps-polea-barra',
  },
  {
    variant: 'extension-triceps-polea.barra-v',
    from: 'extension-triceps-polea',
    to: 'extension-triceps-polea-barra-v',
  },
  { variant: 'curl-mancuernas.inclinado', from: 'curl-mancuernas', to: 'curl-inclinado' },
  { variant: 'sentadilla.goblet', from: 'sentadilla', to: 'sentadilla-goblet' },
  { variant: 'elevacion-piernas.paralelas', from: 'elevacion-piernas', to: 'elevacion-piernas-paralelas' },
];

/** Nombres de fábrica de antes de la migración 14. Solo se cambian si siguen iguales. */
const OLD_EXERCISE_NAMES: Record<string, string> = {
  'press-banca': 'Press banca',
  'press-pecho-sentado': 'Press sentado en máquina',
  'peck-deck': 'Peck deck',
  'cruce-polea': 'Cruce en polea',
  'remo-t': 'Remo T',
  'jalon-pecho': 'Jalón al pecho',
  'remo-sentado-polea': 'Remo sentado en polea',
  'pull-over': 'Pull over',
  'peso-muerto': 'Peso muerto',
  'extension-triceps-polea': 'Extensión de tríceps en polea',
  'patada-burro-sobre-cabeza': 'Patada de burro sobre la cabeza',
  'extension-sobre-cabeza': 'Extensión sobre la cabeza',
  'curl-femoral-tumbado': 'Curl femoral tumbado',
  abductor: 'Abductor',
  aductor: 'Aductor',
  'curl-abdomen': 'Curl para abdomen',
  'elevacion-piernas': 'Elevación de piernas',
};

const OLD_VARIANT_NAMES: Record<string, string> = {
  'cruce-polea.alta': 'Polea alta',
  'cruce-polea.baja': 'Polea baja',
  'jalon-pecho.ancho': 'Polea agarre ancho',
  'jalon-pecho.neutro': 'Polea agarre neutro',
  'remo-sentado-polea.v': 'Agarre V',
  'remo-sentado-polea.ancho': 'Agarre ancho',
  'face-pull.polea': 'Polea con cuerda',
  'pajaros.maquina': 'Peck deck invertido',
  'extension-triceps-polea.cuerda': 'Cuerda',
  'extension-triceps-polea.barra-recta': 'Barra recta',
  'extension-triceps-polea.barra-v': 'Barra V',
  'curl-martillo.polea': 'Polea con cuerda',
  'curl-mancuernas.de-pie': 'De pie',
  'curl-mancuernas.inclinado': 'Banco inclinado',
  'sentadilla.goblet': 'Goblet (mancuerna)',
  'elevacion-piernas.colgado': 'Colgado',
  'elevacion-piernas.paralelas': 'En paralelas',
  ...Object.fromEntries(
    CATALOG_SEED.flatMap((e) => e.variants)
      .filter((v) => v.equipment === 'smith')
      .map((v) => [v.id, 'Smith']),
  ),
};

/**
 * Pasa cada variante de MOVED_VARIANTS a su ejercicio nuevo con sus series, metas y fotos (van por el id
 * de la variante, que no cambia). Cada puesto de rutina que tenía el ejercicio viejo queda con el de la
 * última serie hecha ahí: si siempre hiciste el jalón con agarre neutro, el puesto pasa a ese.
 */
export async function splitGripVariants(db: SQLiteDatabase): Promise<void> {
  const families = new Map<string, string[]>();
  for (const m of MOVED_VARIANTS) {
    families.set(m.from, [...(families.get(m.from) ?? [m.from]), m.to]);
    const v = await db.getFirstAsync<{ exercise_id: string }>(
      `SELECT exercise_id FROM variant WHERE id = ?`,
      m.variant,
    );
    if (v?.exercise_id !== m.from) continue;
    await db.runAsync(
      `UPDATE variant SET exercise_id = ?, is_default = 1, sort_order = 0 WHERE id = ?`,
      m.to,
      m.variant,
    );
    await db.runAsync(`UPDATE exercise_set SET exercise_id = ? WHERE variant_id = ?`, m.to, m.variant);
  }
  // Cada ejercicio con al menos una variante queda con una por defecto.
  await db.runAsync(
    `UPDATE variant SET is_default = 1 WHERE id IN (
       SELECT (SELECT v.id FROM variant v WHERE v.exercise_id = e.id ORDER BY v.sort_order, v.id LIMIT 1)
       FROM exercise e
       WHERE NOT EXISTS (SELECT 1 FROM variant d WHERE d.exercise_id = e.id AND d.is_default = 1))`,
  );
  for (const [from, members] of families) {
    const options = await db.getAllAsync<{ slot: string; position: number }>(
      `SELECT scheduled_exercise_id AS slot, position FROM scheduled_option WHERE exercise_id = ?`,
      from,
    );
    for (const o of options) {
      const last = await db.getFirstAsync<{ exercise_id: string }>(
        `SELECT s.exercise_id FROM exercise_set s JOIN session x ON x.id = s.session_id
         WHERE s.scheduled_exercise_id = ? AND s.exercise_id IN (${members.map(() => '?').join(', ')})
         ORDER BY x.date DESC, s.created_at DESC LIMIT 1`,
        o.slot,
        ...members,
      );
      if (last && last.exercise_id !== from) {
        await db.runAsync(
          `UPDATE scheduled_option SET exercise_id = ? WHERE scheduled_exercise_id = ? AND position = ?`,
          last.exercise_id,
          o.slot,
          o.position,
        );
      }
    }
  }
}

/** Pone los nombres y búsquedas de fábrica actuales. Un nombre que cambiaste tú no se toca. */
export async function renameCatalog(db: SQLiteDatabase): Promise<void> {
  for (const e of CATALOG_SEED) {
    const old = OLD_EXERCISE_NAMES[e.id];
    if (old) {
      await db.runAsync(`UPDATE exercise SET name = ? WHERE id = ? AND is_custom = 0 AND name = ?`, e.name, e.id, old);
    }
    await db.runAsync(`UPDATE exercise SET aliases = ? WHERE id = ? AND is_custom = 0`, e.aliases.join('|'), e.id);
    for (const v of e.variants) {
      const oldV = OLD_VARIANT_NAMES[v.id];
      if (oldV) {
        await db.runAsync(
          `UPDATE variant SET name = ? WHERE id = ? AND is_custom = 0 AND name = ?`,
          v.name,
          v.id,
          oldV,
        );
      }
    }
  }
}

/** Todo junto, en orden: lo que falte del catálogo, un ejercicio por puesto, agarres aparte y nombres. */
export async function fixCatalog(db: SQLiteDatabase): Promise<void> {
  await insertCatalogSeed(db);
  await splitMixedSlots(db);
  await splitGripVariants(db);
  await renameCatalog(db);
}
