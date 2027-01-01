// Las fotos del cuerpo, o el código de recuperación, cuando están bloqueados: el escudo con candado y el botón para abrirlas.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { Shield } from '@/ui/shield';

type Texts = { locked: string; lockedHint: string; unlock: string };

export function PhotosLocked({ texts, onUnlock }: { /** Si no son las fotos. */ texts?: Texts; onUnlock: () => void }) {
  const c = useTheme();
  const { bodyLog } = useT();
  const k = texts ?? bodyLog;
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
        {bodyLog.lockWith}
      </Txt>
    </>
  );
}
