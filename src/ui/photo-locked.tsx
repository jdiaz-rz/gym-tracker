// Las fotos del cuerpo cuando están bloqueadas: el escudo con candado y el botón para abrirlas.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { Shield } from '@/ui/shield';

export function PhotosLocked({ onUnlock }: { onUnlock: () => void }) {
  const c = useTheme();
  const k = useT().bodyLog;
  return (
    <>
      <Card
        style={{ minHeight: 440, marginTop: 18, padding: space.xl, alignItems: 'center', justifyContent: 'center' }}>
        <Shield height={104}>
          <Icon name="lock" size={52} color="#FFFFFF" mono />
        </Shield>
        <Txt variant="heading" style={{ marginTop: space.xl, fontSize: 24, lineHeight: 29, textAlign: 'center' }}>
          {k.locked}
        </Txt>
        <Txt style={{ marginTop: space.sm, marginBottom: 22, textAlign: 'center', color: c.textSoft }}>
          {k.lockedHint}
        </Txt>
        <View style={{ alignSelf: 'stretch' }}>
          <Button title={k.unlock} onPress={onUnlock} />
        </View>
      </Card>
      <Txt variant="small" muted style={{ marginTop: space.lg }}>
        {k.lockWith}
      </Txt>
    </>
  );
}
