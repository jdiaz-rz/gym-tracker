// La última versión de la que la persona ya leyó «Qué hay de nuevo».
import type { SQLiteDatabase } from 'expo-sqlite';

import { getSetting, setSetting } from './settings';

const SEEN = 'news_seen';

export const newsSeen = (db: SQLiteDatabase) => getSetting(db, SEEN);
export const markNewsSeen = (db: SQLiteDatabase, version: string) => setSetting(db, SEEN, version);
