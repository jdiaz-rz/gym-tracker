// Pregunta antes de borrar o quitar algo, siempre igual: qué se borra, qué se conserva, Cancelar y el botón que confirma.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt, SmallButton } from '@/ui/primitives';

export function Confirm({
  text,
  loses,
  keeps,
  note,
  yes,
  busy,
  loose,
  onYes,
  onNo,
}: {
  text: string;
  /** Lo que se borra. */
  loses?: string;
  /** Lo que se conserva. */
  keeps?: string;
  note?: string;
  yes: string;
  busy?: boolean;
  /** Suelta en la pantalla y no dentro de un panel. */
  loose?: boolean;
  onYes: () => void;
  onNo: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const line = (icon: 'trash' | 'check', label: string, what: string) => (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Icon name={icon} size={22} />
      <Txt variant="small" muted style={{ flex: 1 }}>
        {label} <Txt variant="small">{what}</Txt>
      </Txt>
    </View>
  );
  return (
    <View style={{ padding: space.lg, borderRadius: 18, backgroundColor: loose ? c.surface : c.panel }}>
      <Txt variant="subheading">{text}</Txt>
      {loses || keeps ? (
        <View style={{ marginTop: space.md, gap: space.sm }}>
          {loses ? line('trash', t.common.loses, loses) : null}
          {keeps ? line('check', t.common.keeps, keeps) : null}
        </View>
      ) : null}
      {note ? (
        <Txt variant="small" muted style={{ marginTop: loses || keeps ? space.md : 6 }}>
          {note}
        </Txt>
      ) : null}
      <ZoneContext value="panel">
        <View style={{ marginTop: space.lg, flexDirection: 'row', gap: space.sm }}>
          <SmallButton grow title={t.common.cancel} onPress={onNo} />
          <SmallButton grow title={yes} accent disabled={busy} onPress={onYes} />
        </View>
      </ZoneContext>
    </View>
  );
}
