// Las demás series de hoy, debajo de la que se está anotando, y los botones para hacer más, menos o calentar.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space } from '@/theme';
import { SmallButton } from '@/ui/primitives';
import type { SetItem } from '@/ui/set-entry';
import { SetLine } from '@/ui/set-line';

export function SetsList({
  items,
  plan,
  dim,
  dropsOf,
  onPick,
  onHold,
  onLess,
  onMore,
  onWarmup,
  children,
}: {
  items: SetItem[];
  /** Lo que toca, en palabras. */
  plan: string;
  /** Arriba se corrige una guardada: estas quedan apagadas. */
  dim: boolean;
  /** Las bajadas de esa serie. */
  dropsOf: (item: SetItem) => ReactNode;
  onPick: (key: string) => void;
  /** Solo en las guardadas. */
  onHold: (item: SetItem) => void;
  /** Null: ya no puede haber menos. */
  onLess: (() => void) | null;
  onMore: () => void;
  onWarmup: () => void;
  children?: ReactNode;
}) {
  const k = useT().session.entry;
  return (
    <>
      <View style={dim ? { opacity: 0.6 } : { marginTop: space.md }}>
        {items.map((i) => (
          <View key={i.key}>
            <SetLine
              item={i}
              plan={plan}
              onPress={() => onPick(i.key)}
              onHold={i.saved ? () => onHold(i) : undefined}
            />
            {dropsOf(i)}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
        <View style={{ flex: 1 }}>
          <SmallButton icon="remove" title={k.lessSets} disabled={!onLess} onPress={() => onLess?.()} />
        </View>
        <View style={{ flex: 1 }}>
          <SmallButton icon="add" title={k.moreSets} onPress={onMore} />
        </View>
      </View>
      <View style={{ marginTop: space.sm }}>
        <SmallButton icon="add" title={k.addWarmup} onPress={onWarmup} />
      </View>
      {children}
    </>
  );
}
