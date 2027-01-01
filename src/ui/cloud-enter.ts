// Entrar a la cuenta y decidir qué se hace con la copia que ya había: si es de este celular se sigue subiendo, y si es de
// otro se ofrece traerla. Mientras no se decida, este celular no sube nada.
import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { importData, schemaVersion } from '@/db/backup';
import { getCloudCode, setTypedCode } from '@/db/cloud-code';
import { type Backup, type ParseResult, parseBackup } from '@/domain/backup';
import { type CloudCopy, readCloud } from '@/domain/cloud-copy';
import type { Dict } from '@/i18n/es';
import { ACCOUNTS } from '@/i18n/device';
import { openCloud, openWithoutCode } from '@/ui/cloud-copy';
import { bringPhotos } from '@/ui/cloud-photos';
import { listCloudCopies, readCloudCopy, signIn, whoUploads } from '@/ui/cloud-server';
import { CAN_CLOUD, startUploading } from '@/ui/cloud-sync';

import { type GoogleProblem, GoogleSignIn } from '../../modules/google-sign-in';

const CLIENT = process.env.EXPO_PUBLIC_GOOGLE_CLIENT;

/** En iPhone todavía no: Apple pide que también se pueda entrar con Apple, y eso necesita su cuenta de desarrollador. */
export const CAN_ENTER = CAN_CLOUD && ACCOUNTS && GoogleSignIn !== null;

/** `no`: la persona cerró la ventana. Si falla el servidor lanza `CloudError`. */
export async function enterWithGoogle(): Promise<'si' | 'no' | GoogleProblem> {
  // Google firma el resumen y el servidor lo comprueba con el original: así nadie puede usar un pase viejo.
  const nonce = randomUUID();
  const answer = await GoogleSignIn!.ask(CLIENT!, await digestStringAsync(CryptoDigestAlgorithm.SHA256, nonce));
  if (!answer) return 'no';
  if ('problem' in answer) return answer.problem;
  await signIn(answer.token, nonce);
  return 'si';
}

/** La próxima vez Google vuelve a preguntar con cuál cuenta. */
export async function forgetGoogle(): Promise<void> {
  await GoogleSignIn?.forget().catch(() => undefined);
}

/** La copia que hay en la cuenta. `opened`: la abre el código que ya tiene este celular. */
export type FoundCopy = { file: CloudCopy; opened: Backup | null } | 'nueva' | 'danada';

/** Ya se entró. null: no hay nada que decidir, y este celular ya está subiendo. */
export async function settleCloud(db: SQLiteDatabase): Promise<FoundCopy | null> {
  const found = await newestCopy(db);
  const mine = typeof found === 'object' && found?.opened && (await whoUploads()) === 'este';
  if (found && !mine) return found;
  await startUploading(db);
  return null;
}

/** La más nueva que se pueda leer. null: la cuenta no tiene ninguna. */
async function newestCopy(db: SQLiteDatabase): Promise<FoundCopy | null> {
  const rows = await listCloudCopies();
  for (const { id } of rows) {
    const text = await readCloudCopy(id);
    const file = text === null ? 'danada' : readCloud(text);
    if (file === 'nueva') return file;
    if (file === 'danada') continue;
    const code = await getCloudCode(db);
    return { file, opened: code ? await openCloud(file, code) : null };
  }
  return rows.length ? 'danada' : null;
}

/** La copia lista para importar. Con `code` en null, solo la parte abierta. null: ese código no la abre. */
export async function openFound(
  db: SQLiteDatabase,
  file: CloudCopy,
  code: string | null,
  t: Dict,
): Promise<ParseResult | null> {
  const backup = code ? await openCloud(file, code) : openWithoutCode(file);
  return backup && checkFound(db, backup, t);
}

/** Lo mismo que se le revisa a una copia en archivo. */
export const checkFound = async (db: SQLiteDatabase, backup: Backup, t: Dict): Promise<ParseResult> =>
  parseBackup(JSON.stringify(backup), await schemaVersion(db), t);

/**
 * Reemplaza lo de este celular con la copia, y desde ahí sube este. `code`: el que la abrió, si lo escribió la persona.
 * `onArrived`: para que la app vuelva a leer sus datos.
 */
export async function takeCopy(
  db: SQLiteDatabase,
  backup: Backup,
  code: string | null,
  onArrived: () => Promise<void>,
): Promise<void> {
  // Antes de cambiar nada: es lo que más tarda y lo que puede fallar.
  const full = await bringPhotos(backup, code ?? (await getCloudCode(db)));
  await startUploading(db, async () => {
    await importData(db, full, new Date().toISOString());
    if (code) await setTypedCode(db, code);
    await onArrived();
  });
}
