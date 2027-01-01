// Lo que una pantalla de la copia le deja a la otra: el archivo elegido, y lo que hay que decir al volver.
import type { Backup } from '@/domain/backup';
import type { LockedBackup } from '@/domain/locked-backup';

/** El archivo que se va a importar: ya leído, o cerrado con contraseña. */
export type PickedCopy = { closed: LockedBackup } | { backup: Backup };
let picked: PickedCopy | null = null;
export const keepPicked = (copy: PickedCopy | null) => {
  picked = copy;
};
export const pickedCopy = () => picked;

let note: string | null = null;
export const leaveNote = (text: string) => {
  note = text;
};
/** Se dice una sola vez. */
export const takeNote = (): string | null => {
  const text = note;
  note = null;
  return text;
};
