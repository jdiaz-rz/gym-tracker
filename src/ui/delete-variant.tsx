// "Borrar variante" en la tarjeta de una variante propia, con confirmación.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { type VariantUsage, deleteCustomVariant, variantUsage } from '@/db/variant-delete';
import { useT } from '@/i18n';
import { Confirm } from '@/ui/confirm';
import { SmallButton } from '@/ui/primitives';

export function DeleteVariant({ id, name, onDeleted }: { id: string; name: string; onDeleted: () => void }) {
  const t = useT();
  const k = t.catalog.removeVariant;
  const db = useSQLiteContext();
  const [usage, setUsage] = useState<VariantUsage | null>(null);
  const [busy, setBusy] = useState(false);

  if (!usage) {
    return (
      <View style={{ flexDirection: 'row' }}>
        <SmallButton title={k.button} onPress={async () => setUsage(await variantUsage(db, id))} />
      </View>
    );
  }
  return (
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
  );
}
