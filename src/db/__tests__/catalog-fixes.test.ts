/// <reference types="node" />
import { exportData, importData } from '../backup';
import { fixCatalog, MOVED_VARIANTS } from '../catalog-fixes';
import { CATALOG_SEED } from '../catalog-seed';
import { migrate } from '../migrations';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

type Db = ReturnType<typeof openTestDatabase>;
const NOW = '2026-12-20T15:00:00.000Z';

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

/** Deja la base como estaba antes de la migración 14: agarres como variantes y nombres viejos. */
async function makeOld(db: Db) {
  for (const m of MOVED_VARIANTS) {
    await db.runAsync(
      `UPDATE variant SET exercise_id = ?, is_default = 0, sort_order = 9 WHERE id = ?`,
      m.from,
      m.variant,
    );
  }
  await db.runAsync(`UPDATE exercise SET name = 'Jalón al pecho' WHERE id = 'jalon-pecho'`);
  await db.runAsync(`UPDATE exercise SET name = 'Pull over' WHERE id = 'pull-over'`);
  await db.runAsync(`UPDATE variant SET name = 'Polea agarre neutro' WHERE id = 'jalon-pecho.neutro'`);
  await db.runAsync(`UPDATE variant SET name = 'Smith' WHERE id = 'press-banca.smith'`);
}

const jalonSlot = async (db: Db) =>
  (await db.getFirstAsync<{ slot: string }>(
    `SELECT o.scheduled_exercise_id AS slot FROM scheduled_option o
     JOIN scheduled_exercise se ON se.id = o.scheduled_exercise_id
     JOIN routine_day d ON d.id = se.routine_day_id
     WHERE o.exercise_id = 'jalon-pecho' AND d.routine_id = 'arnold-split' ORDER BY d.weekday LIMIT 1`,
  ))!.slot;

async function logSet(db: Db, date: string, slot: string, exerciseId: string, variantId: string) {
  const id = `s.${date}`;
  await db.runAsync(
    `INSERT OR IGNORE INTO session (id, date, routine_day_id, created_at) VALUES (?, ?, NULL, ?)`,
    id,
    date,
    NOW,
  );
  await db.runAsync(
    `INSERT INTO exercise_set (id, session_id, scheduled_exercise_id, exercise_id, variant_id, weight_kg, reps, rir, created_at)
     VALUES (?, ?, ?, ?, ?, 50, 10, NULL, ?)`,
    `${id}.${variantId}`,
    id,
    slot,
    exerciseId,
    variantId,
    NOW,
  );
}

const exerciseOf = async (db: Db, variant: string) =>
  (await db.getFirstAsync<{ e: string }>(`SELECT exercise_id AS e FROM variant WHERE id = ?`, variant))!.e;
const nameOf = async (db: Db, table: 'exercise' | 'variant', id: string) =>
  (await db.getFirstAsync<{ n: string }>(`SELECT name AS n FROM ${table} WHERE id = ?`, id))!.n;

describe('agarres como ejercicios propios y nombres en español', () => {
  it('una base nueva ya viene así: cada ejercicio con una variante por defecto', async () => {
    const db = await fresh();
    for (const m of MOVED_VARIANTS) expect(await exerciseOf(db, m.variant)).toBe(m.to);
    const sinDefecto = await db.getAllAsync(
      `SELECT e.id FROM exercise e WHERE NOT EXISTS (SELECT 1 FROM variant v WHERE v.exercise_id = e.id AND v.is_default = 1)`,
    );
    expect(sinDefecto).toEqual([]);
    const names = await db.getAllAsync<{ name: string }>(`SELECT name FROM exercise ORDER BY name`);
    expect(names.map((n) => n.name)).toEqual(expect.arrayContaining(['Press de banca', 'Aperturas en máquina']));
    expect(names).toHaveLength(CATALOG_SEED.length);
  });

  it('mueve las series al ejercicio nuevo y el puesto pasa al agarre de la última vez', async () => {
    const db = await fresh();
    await makeOld(db);
    const slot = await jalonSlot(db);
    await logSet(db, '2026-12-07', slot, 'jalon-pecho', 'jalon-pecho.ancho');
    await logSet(db, '2026-12-14', slot, 'jalon-pecho', 'jalon-pecho.neutro');
    await db.runAsync(`UPDATE exercise SET name = 'Mi jalón' WHERE id = 'pull-over'`);

    await fixCatalog(db);
    await fixCatalog(db); // se puede repetir sin cambiar nada

    expect(await exerciseOf(db, 'jalon-pecho.neutro')).toBe('jalon-pecho-neutro');
    const sets = await db.getAllAsync<{ exercise_id: string; variant_id: string }>(
      `SELECT exercise_id, variant_id FROM exercise_set ORDER BY id`,
    );
    expect(sets).toEqual([
      { exercise_id: 'jalon-pecho', variant_id: 'jalon-pecho.ancho' },
      { exercise_id: 'jalon-pecho-neutro', variant_id: 'jalon-pecho.neutro' },
    ]);
    const option = await db.getFirstAsync<{ e: string }>(
      `SELECT exercise_id AS e FROM scheduled_option WHERE scheduled_exercise_id = ?`,
      slot,
    );
    expect(option!.e).toBe('jalon-pecho-neutro');
    expect(await nameOf(db, 'exercise', 'jalon-pecho')).toBe('Jalón al pecho agarre ancho');
    expect(await nameOf(db, 'variant', 'jalon-pecho.neutro')).toBe('Polea');
    expect(await nameOf(db, 'variant', 'press-banca.smith')).toBe('Máquina Smith');
    // El nombre que puso la persona se respeta.
    expect(await nameOf(db, 'exercise', 'pull-over')).toBe('Mi jalón');
    const def = await db.getAllAsync(
      `SELECT id FROM variant WHERE exercise_id = 'jalon-pecho-neutro' AND is_default = 1`,
    );
    expect(def).toHaveLength(1);
  });

  it('una copia de seguridad vieja queda arreglada al importarla', async () => {
    const old = await fresh();
    await makeOld(old);
    const backup = await exportData(old, NOW);
    const db = await fresh();
    await importData(db, backup, NOW);
    expect(await exerciseOf(db, 'pull-over.mancuerna')).toBe('pullover-mancuerna');
    expect(await nameOf(db, 'exercise', 'pull-over')).toBe('Pullover en polea');
  });
});
