// Deja la base como recién instalada: sin nada de la persona y con el catálogo de fábrica.
import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrations';

export async function resetDatabase(db: SQLiteDatabase): Promise<void> {
  // Al quitar una tabla, las que dependen de ella no deben frenarlo. `migrate` lo vuelve a prender.
  await db.execAsync(`PRAGMA foreign_keys = OFF`);
  await db.withTransactionAsync(async () => {
    const tables = await db.getAllAsync<{ name: string }>(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`,
    );
    for (const { name } of tables) await db.execAsync(`DROP TABLE "${name}"`);
    // Si la app se cierra aquí, al abrirla se arma de nuevo desde cero.
    await db.execAsync(`PRAGMA user_version = 0`);
  });
  await migrate(db);
  // Con el diario de cambios también vacío no queda nada de lo anterior.
  await db.execAsync(`PRAGMA wal_checkpoint(TRUNCATE)`);
}
