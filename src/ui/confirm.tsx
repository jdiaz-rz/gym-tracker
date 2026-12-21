// Pregunta de confirmación en línea, con el botón que confirma y Cancelar.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space } from '@/theme';
import { Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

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
  const t = useT();
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="small">{text}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <SmallButton title={yes} accent onPress={onYes} />
        <SmallButton title={t.common.cancel} onPress={onNo} />
      </View>
    </View>
  );
}
