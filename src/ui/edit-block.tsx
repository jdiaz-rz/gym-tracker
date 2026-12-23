// Un ejercicio (o una biserie) en Editar hoy y Editar día: se toca para abrirlo y se sube o baja con las flechas.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { Block, ScheduledExercise } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Card, IconButton, Txt } from '@/ui/primitives';
import { Tile } from '@/ui/rows';

export function EditBlock({
  block,
  start,
  first,
  last,
  open,
  onToggle,
  onMove,
  onUnpair,
  detail,
  children,
}: {
  block: Block;
  /** Lugar en la lista del primer ejercicio del bloque. */
  start: number;
  first: boolean;
  last: boolean;
  /** Id del ejercicio abierto. */
  open: string | null;
  onToggle: (id: string) => void;
  onMove: (delta: -1 | 1) => void;
  onUnpair: () => void;
  /** Lo que se lee del ejercicio sin abrirlo. */
  detail: (ex: ScheduledExercise) => string;
  /** Lo que se puede cambiar del ejercicio abierto. */
  children: (ex: ScheduledExercise, index: number) => ReactNode;
}) {
  const c = useTheme();
  const k = useT().today.edit;
  const pair = block.kind === 'biserie';
  const arrows = (
    <View style={{ flexDirection: 'row' }}>
      <IconButton icon="up" label={k.up} disabled={first} onPress={() => onMove(-1)} size={22} />
      <IconButton icon="down" label={k.down} disabled={last} onPress={() => onMove(1)} size={22} />
    </View>
  );
  return (
    <Card style={{ paddingLeft: space.lg, paddingRight: 6, paddingVertical: 6 }}>
      {pair ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt variant="small" muted>
            {k.biserie}
          </Txt>
          {arrows}
        </View>
      ) : null}
      {block.items.map((ex, i) => {
        const on = open === ex.id;
        return (
          <View key={ex.id} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: on }}
                onPress={() => onToggle(ex.id)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 64,
                  paddingVertical: 10,
                  paddingRight: space.sm,
                  flexDirection: 'row',
                  gap: space.md,
                  opacity: pressed ? 0.6 : 1,
                })}>
                <Txt variant="subheading" style={{ width: 18, fontWeight: '400', color: c.textFaint }}>
                  {start + i + 1}
                </Txt>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="subheading">{ex.options.map((o) => o.exerciseName).join(' / ')}</Txt>
                  <Txt variant="small" muted>
                    {detail(ex)}
                  </Txt>
                </View>
              </Pressable>
              {pair ? null : arrows}
            </View>
            {on ? (
              <View style={{ paddingTop: space.sm, paddingRight: 10, paddingBottom: space.md, gap: space.lg }}>
                {children(ex, i)}
              </View>
            ) : null}
          </View>
        );
      })}
      {pair ? (
        <Pressable
          accessibilityRole="button"
          onPress={onUnpair}
          style={({ pressed }) => ({
            minHeight: 52,
            borderTopWidth: 1,
            borderTopColor: c.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
            opacity: pressed ? 0.6 : 1,
          })}>
          <Icon name="unlink" />
          <Txt style={{ fontWeight: '600' }}>{k.unpair}</Txt>
        </Pressable>
      ) : null}
    </Card>
  );
}

/** Biserie, cambiar por otro y quitar. */
export function EditTiles({
  onPair,
  pairOff,
  onReplace,
  replaceOff,
  onRemove,
  removeOff,
}: {
  /** No hay si ya va en biserie. */
  onPair?: () => void;
  pairOff?: boolean;
  onReplace: () => void;
  replaceOff?: boolean;
  onRemove: () => void;
  removeOff?: boolean;
}) {
  const k = useT().today.edit;
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {onPair ? <Tile compact icon="link" title={k.pair} disabled={pairOff} onPress={onPair} /> : null}
      <Tile compact icon="rotate" title={k.replaceButton} disabled={replaceOff} onPress={onReplace} />
      <Tile compact icon="trash" title={k.remove} disabled={removeOff} onPress={onRemove} />
    </View>
  );
}
