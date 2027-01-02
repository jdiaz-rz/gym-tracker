// La copia en la nube como archivo, y el código de recuperación que abre su parte cerrada. Funciones puras; cerrar y
// abrir está en `src/ui/cloud-copy.ts`.
import type { ClosedPart, OpenPart } from './cloud-parts';

export const CLOUD_FORMAT = 'fortka-nube';
/** 2: las fotos de las máquinas van aparte y aquí solo queda su nombre. Una app de antes no sabría traerlas. */
const CLOUD_VERSION = 2;

export type CloudCopy = {
  format: typeof CLOUD_FORMAT;
  version: number;
  /** Momento de la copia (ISO). */
  exportedAt: string;
  open: OpenPart;
  /** La otra parte, cerrada con AES-256-GCM, en base64. */
  closed: string;
};

/**
 * Lo que va cerrado. Lleva la fecha para saber que las dos partes son de la misma copia, y la huella de la abierta
 * (SHA-256) para saber que nadie la cambió en el servidor. Las copias de la app 1.0.1 no traen la huella.
 */
export type Sealed = ClosedPart & { exportedAt: string; openMark?: string };

export const cloudFile = (exportedAt: string, open: OpenPart, closed: string): string =>
  JSON.stringify({ format: CLOUD_FORMAT, version: CLOUD_VERSION, exportedAt, open, closed } satisfies CloudCopy);

/** `nueva`: la hizo una versión de la app más nueva. `danada`: le falta algo o no es una copia de la nube. */
export function readCloud(text: string): CloudCopy | 'nueva' | 'danada' {
  let file: Partial<CloudCopy> | null;
  try {
    file = JSON.parse(text);
  } catch {
    return 'danada';
  }
  if (file?.format !== CLOUD_FORMAT || typeof file.version !== 'number') return 'danada';
  if (file.version > CLOUD_VERSION) return 'nueva';
  const { exportedAt, open, closed } = file;
  const ok =
    typeof exportedAt === 'string' &&
    !Number.isNaN(Date.parse(exportedAt)) &&
    typeof open?.schemaVersion === 'number' &&
    typeof open.tables === 'object' &&
    open.tables !== null &&
    typeof closed === 'string';
  return ok ? (file as CloudCopy) : 'danada';
}

/** Sin I, L, O ni U: a mano se confunden con 1, 0 y V. Son 32, así cada letra sale de 5 bits al azar. */
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CODE_LENGTH = 20;

/** El código a partir de `CODE_LENGTH` bytes al azar: 100 bits, imposible de adivinar probando. */
export const makeCode = (random: Uint8Array): string =>
  Array.from(random.slice(0, CODE_LENGTH), (b) => LETTERS[b & 31]).join('');

/** K7QM-2F9X-…, como se muestra y se escribe en un papel. */
export const showCode = (code: string): string => code.match(/.{1,4}/g)!.join('-');

const plain = (typed: string) =>
  typed
    .toUpperCase()
    .replace(/[\s\-–—_.]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');

/** Lo que se va escribiendo, sin lo que no puede ir en un código. */
export const cleanCode = (typed: string): string =>
  [...plain(typed)]
    .filter((c) => LETTERS.includes(c))
    .slice(0, CODE_LENGTH)
    .join('');

/** Lo que escribió la persona, sin espacios ni guiones y con las letras confundibles cambiadas. null: no puede ser un código. */
export function readCode(typed: string): string | null {
  const code = plain(typed);
  return code.length === CODE_LENGTH && [...code].every((c) => LETTERS.includes(c)) ? code : null;
}

/** De aquí sale la llave, con SHA-256. El código ya es al azar: no necesita las vueltas de una contraseña. */
export const keySource = (code: string): string => `fortka-nube-1:${code}`;

/** De aquí sale el nombre de una foto, con SHA-256. Lleva el código para que el servidor no pueda reconocerla. */
export const photoSource = (code: string, data: string): string => `fortka-foto-1:${code}:${data}`;
const PHOTO = 'nube:';
/** Lo que queda en la copia en lugar de la foto. */
export const photoRef = (name: string): string => PHOTO + name;
/** null: es la foto misma, como en las copias de antes. */
export const photoName = (data: unknown): string | null =>
  typeof data === 'string' && data.startsWith(PHOTO) ? data.slice(PHOTO.length) : null;
