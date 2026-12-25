// El tema elegido, leído apenas abre la app: la animación de entrada sale antes de que la base esté lista.
import { openDatabaseSync } from 'expo-sqlite';

import { SCHEME_KEY, parseScheme, setScheme } from './scheme';

export function recallScheme(): void {
  try {
    const db = openDatabaseSync('gym.db');
    try {
      const row = db.getFirstSync<{ value: string }>('SELECT value FROM setting WHERE key = ?', SCHEME_KEY);
      setScheme(parseScheme(row?.value ?? null));
    } finally {
      db.closeSync();
    }
  } catch {
    // La primera vez todavía no hay ajustes: queda el de siempre.
  }
}

/** En el celular ya queda en la base; solo la web necesita apuntarlo aparte. */
export function rememberScheme(_choice: string): void {}
