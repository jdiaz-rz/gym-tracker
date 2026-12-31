// Para la lectura sin la que una pantalla no puede mostrar nada: si falla, sale «Algo falló» (`failed-screen.tsx`) en vez de
// quedar en blanco. En una parte que no es indispensable no se usa: tumbaría lo demás.
import { useCallback, useState } from 'react';

export function useFail(): (error: unknown) => void {
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  // React solo atrapa lo que se lanza al dibujar, no lo de una promesa.
  if (failure) throw failure.error;
  return useCallback((error: unknown) => setFailure({ error }), []);
}
