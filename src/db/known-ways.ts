// Los tramos sin GPS que se completaron con el camino de una salida anterior. Lo que midió el GPS no se toca.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Proposal, decodeAnswer, encodeAnswer, hasGaps, proposeFill } from '@/domain/known-way';
import { decodePath } from '@/domain/outing-path';

/**
 * Migración 44. `fills`: lo que se respondió y los caminos puestos. `filled_m`: los metros que eso le sumó a la distancia de la
 * salida, para quitarlos si se arrepiente y no contarlos en las marcas.
 */
export async function addTrackFills(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    ALTER TABLE outing_track ADD COLUMN fills TEXT;
    ALTER TABLE outing_track ADD COLUMN filled_m INTEGER NOT NULL DEFAULT 0;
  `);
}

/** En cuántas salidas anteriores se busca. */
const LOOK_BACK = 60;

type Row = {
  path: string;
  fills: string | null;
  filled_m: number;
  sport: string;
  date: string;
  created_at: string;
  distance_m: number | null;
};

export type KnownWayOffer = Proposal & {
  /** Ya dijo que no: no se vuelve a preguntar, pero puede cambiar de idea. */
  refused: boolean;
  /** La distancia de la salida con el camino puesto; null si se corrigió a mano y no cambia. */
  distanceM: number | null;
};

/** El camino de una salida anterior del mismo deporte con el que se puede completar lo que falta de esta, o null. */
export async function findKnownWay(db: SQLiteDatabase, id: string): Promise<KnownWayOffer | null> {
  const row = await db.getFirstAsync<Row>(
    `SELECT t.path, t.fills, t.filled_m, o.sport, o.date, o.created_at, o.distance_m
     FROM outing_track t JOIN outing o ON o.id = t.outing_id WHERE t.outing_id = ?`,
    id,
  );
  if (!row) return null;
  const { no, fills } = decodeAnswer(row.fills);
  const path = decodePath(row.path);
  // Casi ninguna salida tiene huecos: sin ellos no se leen las demás.
  if (!hasGaps(path, fills)) return null;
  const ways = await db.getAllAsync<{ date: string; path: string }>(
    `SELECT o.date, t.path FROM outing o JOIN outing_track t ON t.outing_id = o.id
     WHERE o.sport = ? AND o.id <> ? AND (o.date < ? OR (o.date = ? AND o.created_at < ?))
     ORDER BY o.date DESC, o.created_at DESC LIMIT ${LOOK_BACK}`,
    row.sport,
    id,
    row.date,
    row.date,
    row.created_at,
  );
  function* read() {
    for (const w of ways) yield { date: w.date, path: decodePath(w.path) };
  }
  const found = proposeFill(path, fills, read());
  if (!found) return null;
  const measured = (path.at(-1)?.at(-1)?.m ?? 0) + row.filled_m;
  const own = row.distance_m !== null && Math.abs(measured - row.distance_m) <= 2;
  return { ...found, refused: no, distanceM: own ? row.distance_m! + Math.round(found.extraM) : null };
}

const readFills = async (db: SQLiteDatabase, id: string) =>
  decodeAnswer(
    (await db.getFirstAsync<{ fills: string | null }>(`SELECT fills FROM outing_track WHERE outing_id = ?`, id))
      ?.fills ?? null,
  );

/** Sí fue por ahí: se completa el recorrido y, si la distancia es la del GPS, también sube. */
export async function acceptKnownWay(db: SQLiteDatabase, id: string, offer: KnownWayOffer): Promise<void> {
  await db.withTransactionAsync(async () => {
    const { fills } = await readFills(db, id);
    const more = offer.distanceM === null ? 0 : Math.round(offer.extraM);
    await db.runAsync(
      `UPDATE outing_track SET fills = ?, filled_m = filled_m + ? WHERE outing_id = ?`,
      encodeAnswer({ no: false, fills: [...fills, ...offer.fills] }),
      more,
      id,
    );
    await db.runAsync(`UPDATE outing SET distance_m = distance_m + ? WHERE id = ?`, more, id);
  });
}

/** No fue por ahí: lo que falta queda en línea recta. */
export async function refuseKnownWay(db: SQLiteDatabase, id: string): Promise<void> {
  const { fills } = await readFills(db, id);
  await db.runAsync(`UPDATE outing_track SET fills = ? WHERE outing_id = ?`, encodeAnswer({ no: true, fills }), id);
}

/** Quita los caminos puestos: todo vuelve a la línea recta. */
export async function removeKnownWay(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE outing SET distance_m = distance_m - (SELECT filled_m FROM outing_track WHERE outing_id = outing.id)
       WHERE id = ? AND EXISTS (SELECT 1 FROM outing_track WHERE outing_id = outing.id)`,
      id,
    );
    await db.runAsync(
      `UPDATE outing_track SET fills = ?, filled_m = 0 WHERE outing_id = ?`,
      encodeAnswer({ no: true, fills: [] }),
      id,
    );
  });
}
