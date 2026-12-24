// "Borrar ejercicio" al final de la ficha de un ejercicio propio, con confirmación.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { useT } from '@/i18n';
import { type ExerciseUsage, deleteCustomExercise, exerciseUsage } from '@/db/exercise-delete';
import { localDate } from '@/domain/logging';
import { space } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { Wide } from '@/ui/pieces';
import { Button } from '@/ui/primitives';

export function DeleteExercise({ id, name }: { id: string; name: string }) {
  const k = useT().catalog.remove;
  const db = useSQLiteContext();
  const [usage, setUsage] = useState<ExerciseUsage | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <Wide style={{ marginTop: space.sm }}>
      {usage ? (
        <Confirm
          text={k.confirm(name)}
          loses={usage.sets || usage.days ? k.loses(usage.days) : undefined}
          keeps={usage.sets ? k.keepsHistory(usage.sets) : undefined}
          note={usage.sets ? undefined : k.noHistory}
          yes={k.yes}
          busy={busy}
          onYes={async () => {
            setBusy(true);
            await deleteCustomExercise(db, id, localDate(new Date()));
            if (router.canGoBack()) router.back();
            else router.replace('/ejercicios');
          }}
          onNo={() => setUsage(null)}
        />
      ) : (
        <Button
          kind="secondary"
          icon="trash"
          title={k.button}
          onPress={async () => setUsage(await exerciseUsage(db, id))}
        />
      )}
    </Wide>
  );
}
