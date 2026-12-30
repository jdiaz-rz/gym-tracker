// Pregunta antes de borrar o quitar algo, siempre igual: qué se borra, qué se conserva, Cancelar y el botón que confirma.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { ZoneContext, space, useTheme } from '@/theme';
import { BottomSheet } from '@/ui/bottom-sheet';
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
  sheet,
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
  /** Se abre desde abajo, encima de la pantalla: para lo que borra mucho. */
  sheet?: boolean;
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
  const body = (
    <>
      {loses || keeps ? (
        <View style={{ marginTop: sheet ? 0 : space.md, gap: sheet ? space.md : space.sm }}>
          {loses ? line('trash', t.common.loses, loses) : null}
          {keeps ? line('check', t.common.keeps, keeps) : null}
        </View>
      ) : null}
      {note ? (
        <Txt variant="small" muted style={{ marginTop: loses || keeps ? space.md : 6 }}>
          {note}
        </Txt>
      ) : null}
      <ZoneContext value={sheet ? 'float' : 'panel'}>
        <View style={{ marginTop: space.lg, flexDirection: 'row', gap: space.sm }}>
          <SmallButton grow title={t.common.cancel} onPress={onNo} />
          <SmallButton grow title={yes} accent disabled={busy} onPress={onYes} />
        </View>
      </ZoneContext>
    </>
  );
  if (sheet)
    return (
      <BottomSheet title={text} plain onClose={onNo}>
        {body}
      </BottomSheet>
    );
  return (
    <View style={{ padding: space.lg, borderRadius: 18, backgroundColor: loose ? c.surface : c.panel }}>
      <Txt variant="subheading">{text}</Txt>
      {body}
    </View>
  );
}
