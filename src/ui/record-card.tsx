// Aviso de récord nuevo en la hoja de un ejercicio.
import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Card, Txt } from '@/ui/primitives';

export function RecordCard({ detail }: { detail: string }) {
  const c = useTheme();
  const t = useT();
  return (
    <Card
      accessibilityLiveRegion="polite"
      style={{
        marginTop: space.lg,
        padding: space.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderColor: c.accent,
      }}>
      <Ionicons name="trophy" size={28} color={c.warning} />
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '800' }}>{t.session.sheet.newRecord}</Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
    </Card>
  );
}
