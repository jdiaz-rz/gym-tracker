// Un ejercicio (o una biserie) en Editar hoy y Editar día: se toca para abrirlo, y se cambia de
// puesto con las flechas o sosteniéndolo y arrastrándolo.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { Picture } from '@/db/pictures';
import { type Block, type ScheduledExercise, proposedOption } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { DragHandle, useHold } from '@/ui/drag-list';
import { ExercisePicture } from '@/ui/exercise-picture';
import { FocusBox, FocusPanel, useRowColors } from '@/ui/focus';
import { Icon } from '@/ui/icon';
import { Card, IconButton, Txt } from '@/ui/primitives';
import { Tile } from '@/ui/rows';

export function EditBlock({
  block,
  pictures,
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
  /** La figura de cada ejercicio; null mientras carga. */
  pictures: Map<string, Picture> | null;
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
  const k = useT().today.edit;
  const pair = block.kind === 'biserie';
  const here = block.items.some((ex) => ex.id === open);
  const alone = !pair && here;
  const row = useRowColors(alone, open !== null && !here);
  const arrows = (
    <View style={{ flexDirection: 'row' }}>
      <IconButton icon="up" label={k.up} disabled={first} onPress={() => onMove(-1)} size={22} color={row.icon} />
      <IconButton icon="down" label={k.down} disabled={last} onPress={() => onMove(1)} size={22} color={row.icon} />
    </View>
  );
  return (
    <Card style={{ padding: alone ? 0 : 6 }}>
      {pair ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 10 }}>
          <Txt variant="small" muted>
            {k.biserie}
          </Txt>
          {arrows}
        </View>
      ) : null}
      {block.items.map((ex, i) => (
        <EditRow
          key={ex.id}
          ex={ex}
          picture={pictures?.get(proposedOption(ex).exerciseId)}
          number={start + i + 1}
          on={open === ex.id}
          dim={open !== null && open !== ex.id}
          line={i > 0 && open !== ex.id && open !== block.items[i - 1].id}
          detail={detail(ex)}
          arrows={pair ? null : arrows}
          onToggle={() => onToggle(ex.id)}>
          {open === ex.id ? children(ex, i) : null}
        </EditRow>
      ))}
      {pair ? (
        <Pressable
          accessibilityRole="button"
          onPress={onUnpair}
          style={({ pressed }) => ({
            minHeight: 52,
            paddingHorizontal: 10,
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

function EditRow({
  ex,
  picture,
  number,
  on,
  dim,
  line,
  detail,
  arrows,
  onToggle,
  children,
}: {
  ex: ScheduledExercise;
  picture: Picture | undefined;
  number: number;
  on: boolean;
  /** Hay otro abierto. */
  dim: boolean;
  /** Con la raya que lo separa del de arriba. */
  line: boolean;
  detail: string;
  /** Las flechas para subirlo o bajarlo; en una biserie van arriba, porque se mueven los dos. */
  arrows: ReactNode;
  onToggle: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  const row = useRowColors(on, dim);
  const hold = useHold();
  const alone = arrows !== null;
  return (
    <FocusBox on={on} alone={alone}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderTopWidth: line ? 1 : 0,
          borderTopColor: c.border,
          paddingLeft: on && alone ? space.lg : 10,
          paddingRight: on && alone ? 6 : 0,
          paddingVertical: on ? (alone ? 6 : space.xs) : 0,
        }}>
        <View style={{ flex: 1 }}>
          <DragHandle>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: on }}
              onPress={onToggle}
              {...hold}
              style={({ pressed }) => ({
                minHeight: 64,
                paddingVertical: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                opacity: pressed ? 0.6 : 1,
              })}>
              <ExercisePicture of={picture} size={48} dim={dim} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="subheading" style={[{ color: row.title }, on ? { fontSize: 20, lineHeight: 25 } : null]}>
                  <Txt variant="subheading" style={{ fontWeight: '400', color: on ? row.soft : c.textFaint }}>
                    {`${number}  `}
                  </Txt>
                  {ex.options.map((o) => o.exerciseName).join(' / ')}
                </Txt>
                <Txt variant="small" style={{ color: row.soft }}>
                  {detail}
                </Txt>
              </View>
            </Pressable>
          </DragHandle>
        </View>
        {arrows}
      </View>
      {on ? <FocusPanel alone={alone}>{children}</FocusPanel> : null}
    </FocusBox>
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
