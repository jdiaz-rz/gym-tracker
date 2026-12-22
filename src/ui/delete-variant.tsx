// "Borrar variante" en la tarjeta de una variante propia, con confirmación.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { type VariantUsage, deleteCustomVariant, variantUsage } from '@/db/variant-delete';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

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
    <View style={{ gap: space.sm }}>
      <Txt>{t.catalog.remove.confirm(name)}</Txt>
      <Txt variant="small" muted>
        {usage.sets ? k.keepsHistory(usage.sets) : usage.goals ? k.losesGoal : t.catalog.remove.noHistory}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <SmallButton
          title={t.catalog.remove.yes}
          accent
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            await deleteCustomVariant(db, id);
            onDeleted();
          }}
        />
        <SmallButton title={t.common.cancel} onPress={() => setUsage(null)} />
      </View>
    </View>
  );
}
