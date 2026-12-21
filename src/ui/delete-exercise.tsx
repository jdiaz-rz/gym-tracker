// "Borrar ejercicio" al final de la ficha de un ejercicio propio, con confirmación.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type ExerciseUsage, deleteCustomExercise, exerciseUsage } from '@/db/exercise-delete';
import { localDate } from '@/domain/logging';
import { space } from '@/theme';
import { Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

export function DeleteExercise({ id, name }: { id: string; name: string }) {
  const k = useT().catalog.remove;
  const t = useT();
  const db = useSQLiteContext();
  const [usage, setUsage] = useState<ExerciseUsage | null>(null);
  const [busy, setBusy] = useState(false);

  if (!usage) {
    return (
      <View style={{ flexDirection: 'row', marginTop: space.xl }}>
        <SmallButton title={k.button} onPress={async () => setUsage(await exerciseUsage(db, id))} />
      </View>
    );
  }
  return (
    <View style={{ gap: space.sm, marginTop: space.xl }}>
      <Txt>{k.confirm(name)}</Txt>
      <Txt variant="small" muted>
        {usage.sets ? k.keepsHistory(usage.sets) : k.noHistory}
      </Txt>
      {usage.days ? (
        <Txt variant="small" muted>
          {k.inRoutines(usage.days)}
        </Txt>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <SmallButton
          title={k.yes}
          accent
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            await deleteCustomExercise(db, id, localDate(new Date()));
            if (router.canGoBack()) router.back();
            else router.replace('/ejercicios');
          }}
        />
        <SmallButton title={t.common.cancel} onPress={() => setUsage(null)} />
      </View>
    </View>
  );
}
