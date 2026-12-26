// Un ejercicio (o una biserie) en Editar hoy y Editar día: se toca para abrirlo, y se cambia de
// puesto sosteniéndolo y arrastrándolo.
import type { ReactNode } from 'react';
import { type AccessibilityActionEvent, Pressable, type PressableProps, View } from 'react-native';

import type { Picture } from '@/db/pictures';
import { type Block, type ScheduledExercise, proposedOption } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { DragHandle, useHeld, useHold } from '@/ui/drag-list';
import { ExercisePicture } from '@/ui/exercise-picture';
import { FocusBox, FocusPanel, useRowColors } from '@/ui/focus';
import { Icon } from '@/ui/icon';
import { Card, Txt } from '@/ui/primitives';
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
  const held = useHeld();
  // Con lector de pantalla no se arrastra: ahí se sube y se baja desde las acciones del renglón.
  const moves = {
    accessibilityActions: [
      ...(first ? [] : [{ name: 'up', label: k.up }]),
      ...(last ? [] : [{ name: 'down', label: k.down }]),
    ],
    onAccessibilityAction: (e: AccessibilityActionEvent) => onMove(e.nativeEvent.actionName === 'up' ? -1 : 1),
  };
  return (
    <Card style={[{ padding: alone ? 0 : 6 }, held ? { backgroundColor: 'transparent' } : null]}>
      {pair ? (
        <DragHandle>
          <View style={{ minHeight: 40, paddingLeft: 10, justifyContent: 'center' }}>
            <Txt variant="small" muted>
              {k.biserie}
            </Txt>
          </View>
        </DragHandle>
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
          alone={!pair}
          moves={moves}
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
  alone,
  moves,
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
  /** No va en biserie. */
  alone: boolean;
  moves: Pick<PressableProps, 'accessibilityActions' | 'onAccessibilityAction'>;
  onToggle: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  const row = useRowColors(on, dim);
  const hold = useHold();
  const held = useHeld();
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
              {...moves}
              style={({ pressed }) => ({
                minHeight: 64,
                paddingVertical: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                opacity: pressed && !held ? 0.6 : 1,
              })}>
              <View>
                <ExercisePicture of={picture} size={50} dim={dim} />
                <Badge n={number} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="subheading" style={[{ color: row.title }, on ? { fontSize: 20, lineHeight: 25 } : null]}>
                  {ex.options.map((o) => o.exerciseName).join(' / ')}
                </Txt>
                <Txt variant="small" style={{ color: row.soft }}>
                  {detail}
                </Txt>
              </View>
            </Pressable>
          </DragHandle>
        </View>
      </View>
      {on ? <FocusPanel alone={alone}>{children}</FocusPanel> : null}
    </FocusBox>
  );
}

/** El puesto del ejercicio, en la esquina de su figura. */
function Badge({ n }: { n: number }) {
  const c = useTheme();
  return (
    <View
      style={{
        position: 'absolute',
        left: -5,
        top: -5,
        minWidth: 20,
        height: 20,
        paddingHorizontal: 5,
        borderRadius: 10,
        backgroundColor: c.light ? '#0F0F0F' : '#F2F2F2',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Txt style={{ fontSize: 12, lineHeight: 16, fontWeight: '700', color: c.light ? '#F0F0F0' : '#0A0A0A' }}>{n}</Txt>
    </View>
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
