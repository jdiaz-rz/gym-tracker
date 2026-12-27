// La serie guardada que se está corrigiendo: en rojo, aparte de las demás.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { Card, IconButton, Txt } from '@/ui/primitives';

export function FixCard({
  title,
  text,
  onClose,
  children,
}: {
  title: string;
  /** Como está guardada. */
  text: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <Card style={{ marginTop: space.sm, backgroundColor: c.accent, padding: space.xs, paddingTop: 0 }}>
      <ZoneContext value="red">
        <View style={{ paddingVertical: 10, paddingLeft: space.md, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Txt accessibilityRole="header" variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
              {title}
            </Txt>
            <Txt variant="small" style={{ color: c.onAccentMuted }}>
              {text}
            </Txt>
          </View>
          <IconButton icon="close" label={t.session.entry.close} onPress={onClose} />
        </View>
      </ZoneContext>
      <View style={{ padding: space.md, paddingTop: space.lg, borderRadius: 18, backgroundColor: c.tone('#1A1A1A') }}>
        {children}
      </View>
    </Card>
  );
}
