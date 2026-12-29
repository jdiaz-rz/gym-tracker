// El idioma, el tema, el último deporte y el cuerpo que se dibuja, guardados: al abrir la app y al traer una copia.
import type { SQLiteDatabase } from 'expo-sqlite';

import { getTint } from '@/db/level';
import { getSport } from '@/db/outings';
import { getProfile } from '@/db/profile';
import { getSetting } from '@/db/settings';
import { parseLangChoice, resolveLang, setLang } from '@/i18n';
import { rememberScheme } from '@/theme/remember';
import { SCHEME_KEY, parseScheme, setScheme } from '@/theme/scheme';
import { setTint } from '@/ui/body-tint';
import { setFigure } from '@/ui/current-figure';
import { setSport } from '@/ui/current-sport';

export async function loadChoices(db: SQLiteDatabase): Promise<void> {
  setLang(resolveLang(parseLangChoice(await getSetting(db, 'language'))));
  const scheme = parseScheme(await getSetting(db, SCHEME_KEY));
  setScheme(scheme);
  rememberScheme(scheme);
  setSport(await getSport(db));
  setTint(await getTint(db));
  setFigure((await getProfile(db)).sex);
}
