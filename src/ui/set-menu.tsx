// Lo que se abre al sostener una serie (o un calentamiento) ya guardada.
import { setText } from '@/domain/logging';
import { useT } from '@/i18n';
import { HoldMenu } from '@/ui/hold-menu';
import type { SetItem } from '@/ui/set-entry';

export function SetMenu({
  item,
  canSwap,
  onCorrect,
  onSwap,
  onDrop,
  onRemove,
  onClose,
}: {
  item: SetItem;
  /** Se puede pasar de serie a calentamiento, o al revés. */
  canSwap: boolean;
  onCorrect: () => void;
  onSwap: () => void;
  /** Bajarle el peso; sin esto, no se puede. */
  onDrop?: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const k = t.session.entry;
  const { warmup, number, variant, initial } = item;
  return (
    <HoldMenu
      icon="check"
      title={warmup ? k.warmup(number) : t.session.row.name(number)}
      note={setText(initial.load, variant.unit, initial.reps, t, variant.timed)}
      onClose={onClose}
      actions={[
        { icon: 'edit', title: variant.timed ? k.correct : k.correctSet, onPress: onCorrect },
        { icon: 'swapDay', title: warmup ? k.toSet : k.toWarmup, disabled: !canSwap, onPress: onSwap },
        ...(onDrop ? [{ icon: 'down' as const, title: t.drops.short, onPress: onDrop }] : []),
        { icon: 'trash', title: warmup ? k.removeWarmup : k.removeSet, danger: true, onPress: onRemove },
      ]}
    />
  );
}
