// Al final de la ficha de un ejercicio propio: cambiarle el nombre o borrarlo, con su confirmación.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type ExerciseUsage, deleteCustomExercise, exerciseUsage } from '@/db/exercise-delete';
import { localDate } from '@/domain/logging';
import { space } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { Wide } from '@/ui/pieces';
import { Button } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';

export function CustomExerciseButtons({ id, name, onRename }: { id: string; name: string; onRename: () => void }) {
  const { remove: k, rename } = useT().catalog;
  const db = useSQLiteContext();
  const [usage, setUsage] = useState<ExerciseUsage | null>(null);
  const [busy, setBusy] = useBusy();

  return (
    <Wide style={{ marginTop: space.sm }}>
      {usage ? (
        <Confirm
          loose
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
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button tight kind="secondary" icon="edit" title={rename.change} onPress={onRename} />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              tight
              kind="secondary"
              icon="trash"
              title={k.button}
              onPress={async () => setUsage(await exerciseUsage(db, id))}
            />
          </View>
        </View>
      )}
    </Wide>
  );
}
