import { useEffect, useState } from 'react';

import { onAnyFailure } from '@/ui/fail-watch';

/** Para apagar un botón mientras guarda. Si el guardado falla se vuelve a encender, para poder intentarlo otra vez. */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  useEffect(() => onAnyFailure(() => setBusy(false)), []);
  return [busy, setBusy] as const;
}
