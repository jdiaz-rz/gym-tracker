// En el navegador la base no se puede leer al instante: el tema se apunta también en su memoria.
import { SCHEME_KEY, parseScheme, setScheme } from './scheme';

export function recallScheme(): void {
  try {
    setScheme(parseScheme(localStorage.getItem(SCHEME_KEY)));
  } catch {
    // Sin memoria del navegador, el tema llega con la base.
  }
}

export function rememberScheme(choice: string): void {
  try {
    localStorage.setItem(SCHEME_KEY, choice);
  } catch {
    // Igual queda guardado en la base.
  }
}
