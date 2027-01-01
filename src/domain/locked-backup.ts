// La copia cerrada con contraseña: cómo es el archivo y qué contraseña sirve. Funciones puras; cerrar y abrir está en
// `src/ui/backup-lock.ts`.

export const LOCKED_FORMAT = 'gym-copia-cerrada';
const LOCKED_VERSION = 1;

/** Vueltas que hay que dar por cada contraseña que se prueba: lo que pide OWASP para PBKDF2 con SHA-256. */
export const ROUNDS = 600_000;
/** Un archivo dañado o hecho a propósito no puede dejar el celular pensando para siempre. */
const MAX_ROUNDS = 5_000_000;

export const MIN_PASSWORD = 8;

/** Con qué se cierran las copias. La contraseña no se guarda: solo la llave que sale de ella. */
export type BackupLock = {
  /** En hexadecimal. */
  key: string;
  /** En base64; distinta cada vez que se pone una contraseña. */
  salt: string;
  rounds: number;
  hint: string | null;
};

export type LockedBackup = {
  format: typeof LOCKED_FORMAT;
  version: number;
  /** Momento de la copia (ISO). Se ve sin la contraseña, igual que la pista. */
  exportedAt: string;
  hint: string | null;
  salt: string;
  rounds: number;
  /** La copia de siempre, cerrada con AES-256-GCM: vector, contenido y sello, en base64. */
  data: string;
};

export const lockedFile = (lock: BackupLock, exportedAt: string, data: string): string =>
  JSON.stringify({
    format: LOCKED_FORMAT,
    version: LOCKED_VERSION,
    exportedAt,
    hint: lock.hint,
    salt: lock.salt,
    rounds: lock.rounds,
    data,
  } satisfies LockedBackup);

/** null: no es una copia cerrada. `nueva`: la hizo una versión de la app más nueva. `danada`: le falta algo. */
export function readLocked(text: string): LockedBackup | 'nueva' | 'danada' | null {
  // Las abiertas pesan mucho para leerlas dos veces: basta con el comienzo.
  if (!text.slice(0, 200).includes(LOCKED_FORMAT)) return null;
  let file: Partial<LockedBackup> | null;
  try {
    file = JSON.parse(text);
  } catch {
    return 'danada';
  }
  if (file?.format !== LOCKED_FORMAT) return null;
  if (typeof file.version !== 'number') return 'danada';
  if (file.version > LOCKED_VERSION) return 'nueva';
  const { exportedAt, hint, salt, rounds, data } = file;
  const ok =
    typeof exportedAt === 'string' &&
    !Number.isNaN(Date.parse(exportedAt)) &&
    (hint === null || typeof hint === 'string') &&
    typeof salt === 'string' &&
    typeof data === 'string' &&
    Number.isInteger(rounds) &&
    rounds! > 0 &&
    rounds! <= MAX_ROUNDS;
  return ok ? (file as LockedBackup) : 'danada';
}

/** El teclado suele dejar un espacio al final. */
const tidy = (password: string) => password.trim().normalize('NFKC');

/** La contraseña con solo letras simples y signos: así una ñ o una tilde dan la misma llave en cualquier aparato. */
export const plainPassword = (password: string) => encodeURIComponent(tidy(password));

export type PasswordProblem = 'corta' | 'distinta' | 'pista';

/** Por qué no sirve la contraseña nueva, o null si sirve. */
/** Qué tan difícil es de adivinar: 0 vacía, 1 corta, 2 sirve, 3 muy buena. */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 {
  const plain = tidy(password);
  const letters = [...plain].length;
  if (!letters) return 0;
  if (letters < MIN_PASSWORD) return 1;
  return letters >= 14 || plain.split(/\s+/).length > 2 ? 3 : 2;
}

export function passwordProblem(password: string, again: string, hint: string): PasswordProblem | null {
  const chosen = tidy(password);
  if ([...chosen].length < MIN_PASSWORD) return 'corta';
  if (chosen !== tidy(again)) return 'distinta';
  // La pista se ve sin la contraseña.
  if (tidy(hint).toLowerCase().includes(chosen.toLowerCase())) return 'pista';
  return null;
}
