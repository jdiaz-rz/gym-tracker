// El texto completo de la política de datos: en su pantalla y dentro del aviso que pide el permiso.
import { View } from 'react-native';

import { fullDayMonth } from '@/domain/logging';
import { POLICY } from '@/domain/privacy';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

export function PolicyText() {
  const c = useTheme();
  const t = useT();
  const k = t.privacy.policy;
  return (
    <View style={{ gap: space.xl }}>
      <Txt variant="small" muted>
        {k.version(POLICY.version, fullDayMonth(POLICY.from, '', t))}
      </Txt>
      {k.sections(POLICY.responsible, POLICY.email).map((s) => (
        <View key={s.title} style={{ gap: space.sm }}>
          <Txt variant="heading" accessibilityRole="header">
            {s.title}
          </Txt>
          {s.text.map((p) => (
            <Txt key={p} style={{ lineHeight: 23, color: c.textSoft }}>
              {p}
            </Txt>
          ))}
        </View>
      ))}
    </View>
  );
}
