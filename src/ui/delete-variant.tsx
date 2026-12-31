// "Borrar variante" en la tarjeta de una variante propia, con confirmación.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { type VariantUsage, deleteCustomVariant, variantUsage } from '@/db/variant-delete';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { LinkRow } from '@/ui/rows';
import { useBusy } from '@/ui/use-busy';

export function DeleteVariant({ id, name, onDeleted }: { id: string; name: string; onDeleted: () => void }) {
  const t = useT();
  const k = t.catalog.removeVariant;
  const db = useSQLiteContext();
  const [usage, setUsage] = useState<VariantUsage | null>(null);
  const [busy, setBusy] = useBusy();

  if (!usage) {
    return (
      <LinkRow panel="hace" icon="trash" title={k.button} onPress={async () => setUsage(await variantUsage(db, id))} />
    );
  }
  return (
    <View style={{ marginBottom: space.md }}>
      <Confirm
        text={t.catalog.remove.confirm(name)}
        keeps={usage.sets ? t.catalog.remove.keepsHistory(usage.sets) : undefined}
        note={usage.sets ? k.noMore : usage.goals ? k.losesGoal : t.catalog.remove.noHistory}
        yes={t.catalog.remove.yes}
        busy={busy}
        onYes={async () => {
          setBusy(true);
          await deleteCustomVariant(db, id);
          onDeleted();
        }}
        onNo={() => setUsage(null)}
      />
    </View>
  );
}
