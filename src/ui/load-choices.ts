// El idioma y el último deporte guardados: al abrir la app y al traer una copia.
import type { SQLiteDatabase } from 'expo-sqlite';

import { getSport } from '@/db/outings';
import { getSetting } from '@/db/settings';
import { parseLangChoice, resolveLang, setLang } from '@/i18n';
import { setSport } from '@/ui/current-sport';

export async function loadChoices(db: SQLiteDatabase): Promise<void> {
  setLang(resolveLang(parseLangChoice(await getSetting(db, 'language'))));
  setSport(await getSport(db));
}
