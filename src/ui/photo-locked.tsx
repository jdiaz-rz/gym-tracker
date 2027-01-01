// Las fotos del cuerpo, o el código de recuperación, cuando están bloqueados: el escudo con candado y el botón para abrirlas.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { Shield } from '@/ui/shield';

type Texts = { locked: string; lockedHint: string; unlock: string };

export function PhotosLocked({
  texts,
  behind,
  onUnlock,
}: {
  /** Si no son las fotos. */
  texts?: Texts;
  /** Lo que se asoma detrás del escudo. */
  behind?: ReactNode;
  onUnlock: () => void;
}) {
  const c = useTheme();
  const { bodyLog } = useT();
  const k = texts ?? bodyLog;
  return (
    <>
      <Card
        style={{
          minHeight: behind ? undefined : 440,
          marginTop: 18,
          paddingHorizontal: behind ? space.lg : space.xl,
          paddingTop: behind ? 0 : space.xl,
          paddingBottom: behind ? space.lg : space.xl,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}>
        {behind ? <View style={{ alignSelf: 'stretch', marginBottom: -66, opacity: 0.4 }}>{behind}</View> : null}
        <Shield height={104}>
          <Icon name="lock" size={52} color="#FFFFFF" mono />
        </Shield>
        <Txt variant="heading" style={{ marginTop: space.lg, fontSize: 24, lineHeight: 29, textAlign: 'center' }}>
          {k.locked}
        </Txt>
        <Txt style={{ marginTop: 6, marginBottom: 22, textAlign: 'center', color: c.textSoft }}>{k.lockedHint}</Txt>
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
