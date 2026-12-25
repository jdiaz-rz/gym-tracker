// El idioma, el último deporte y el cuerpo que se dibuja, guardados: al abrir la app y al traer una copia.
import type { SQLiteDatabase } from 'expo-sqlite';

import { getSport } from '@/db/outings';
import { getProfile } from '@/db/profile';
import { getSetting } from '@/db/settings';
import { parseLangChoice, resolveLang, setLang } from '@/i18n';
import { setFigure } from '@/ui/current-figure';
import { setSport } from '@/ui/current-sport';

export async function loadChoices(db: SQLiteDatabase): Promise<void> {
  setLang(resolveLang(parseLangChoice(await getSetting(db, 'language'))));
  setSport(await getSport(db));
  setFigure((await getProfile(db)).sex);
}
