// En iPhone, antes de abrir la lista de carpetas: qué hay que tocar en ella, porque abre donde no hay nada.
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Alert, IconShield } from '@/ui/cloud-pieces';
import { Page } from '@/ui/page';
import { Button, Txt } from '@/ui/primitives';
import { RowsCard } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';

/** `onPick` abre la lista; falla si esa carpeta no se puede usar. */
export function PickFolder({ onPick }: { onPick: () => Promise<void> }) {
  const c = useTheme();
  const t = useT();
  const k = t.autoBackup.pick;
  const [busy, setBusy] = useBusy();
  const [bad, setBad] = useState(false);
  const pick = async () => {
    setBusy(true);
    setBad(false);
    try {
      await onPick();
    } catch {
      setBad(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page
      badge={<IconShield icon="folder" height={96} />}
      title={k.title}
      text={k.text}
      foot={<Button icon="folder" title={k.go} disabled={busy} onPress={pick} />}>
      <RowsCard style={{ marginTop: 22, paddingVertical: 0 }}>
        {k.steps.map((step, i) => (
          <View key={step.title} style={{ paddingVertical: space.lg, flexDirection: 'row', gap: 14 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: c.accent,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Txt style={{ fontWeight: '600', color: c.onAccent }}>{i + 1}</Txt>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Txt variant="subheading">{step.title}</Txt>
              <Txt style={{ color: c.textSoft }}>{step.text}</Txt>
            </View>
          </View>
        ))}
      </RowsCard>
      <Txt variant="small" muted style={{ marginTop: 14 }}>
        {k.note}
      </Txt>
      {bad ? (
        <View style={{ marginTop: 18 }}>
          <Alert>{t.autoBackup.noFolder}</Alert>
        </View>
      ) : null}
    </Page>
  );
}
