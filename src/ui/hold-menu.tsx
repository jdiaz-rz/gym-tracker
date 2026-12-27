// Menú corto que se abre al sostener algo ya guardado: lo mismo que se puede hacer al tocarlo, pero de una vez.
import type { ReactNode } from 'react';
import { Platform, Vibration, View } from 'react-native';

import { useT } from '@/i18n';
import type { IconName } from '@/ui/icon';
import { MenuRow, TextButton } from '@/ui/pieces';
import { Window } from '@/ui/window';

/** Lo que va en el `Pressable` que lo abre: vibra corto al llegar. */
export function holding(open: (() => void) | undefined) {
  if (!open) return null;
  return {
    delayLongPress: 400,
    onLongPress: () => {
      if (Platform.OS !== 'web') Vibration.vibrate(20);
      open();
    },
  };
}

export type HoldAction = { icon: IconName; title: string; disabled?: boolean; onPress: () => void };

export function HoldMenu({
  title,
  note,
  actions,
  children,
  onClose,
}: {
  title: string;
  note?: string;
  actions: HoldAction[];
  /** En lugar de las acciones: una pregunta antes de seguir. */
  children?: ReactNode;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Window title={title} note={note} onClose={onClose}>
      <View style={{ marginTop: 10 }}>
        {children ?? (
          <>
            {actions.map((a, i) => (
              <MenuRow key={a.title} first={i === 0} {...a} />
            ))}
            <TextButton title={t.common.cancel} onPress={onClose} />
          </>
        )}
      </View>
    </Window>
  );
}
