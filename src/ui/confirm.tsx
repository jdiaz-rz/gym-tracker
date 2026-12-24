// Pregunta de confirmación en línea, con el botón que confirma y Cancelar.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { FocusPanelContext, space, useTheme } from '@/theme';
import { Txt, SmallButton } from '@/ui/primitives';

export function Confirm({
  text,
  yes,
  onYes,
  onNo,
}: {
  text: string;
  yes: string;
  onYes: () => void;
  onNo: () => void;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <View style={{ padding: space.lg, borderRadius: 18, backgroundColor: c.panel, gap: 14 }}>
      <Txt style={{ fontWeight: '600' }}>{text}</Txt>
      <FocusPanelContext value={true}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <SmallButton grow title={t.common.cancel} onPress={onNo} />
          <SmallButton grow title={yes} accent onPress={onYes} />
        </View>
      </FocusPanelContext>
    </View>
  );
}
