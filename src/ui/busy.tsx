// «Está ocupada» en la hoja de un ejercicio: tres reemplazos para hoy, con el peso con que empezar cada uno, o dejarlo
// para después.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { type Replacement, loadReplacements } from '@/db/busy';
import type { BodyState } from '@/domain/discomfort';
import { loadText, localDate, setText } from '@/domain/logging';
import { formatClock } from '@/domain/rest';
import type { ScheduledExercise } from '@/domain/routine';
import type { Picked } from '@/domain/today';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { contentWidth, space, useTheme } from '@/theme';
import { ExercisePicker } from '@/ui/exercise-picker';
import { ExercisePicture } from '@/ui/exercise-picture';
import { HoldMenu } from '@/ui/hold-menu';
import { Icon, type IconName } from '@/ui/icon';
import { SmallButton, Txt } from '@/ui/primitives';

type Props = {
  variantId: string;
  /** Su puesto en la lista de hoy. */
  ex: ScheduledExercise;
  /** Lo demás que no se propone: lo que ya está hoy y, si este ya reemplaza a otro, el de la rutina. */
  others: ScheduledExercise[];
  body: BodyState;
  /** En descarga no se dice el peso: ahí se usa menos. */
  weights: boolean;
  /** Ya tiene series: no se puede cambiar por otro, solo dejar para después. */
  started: boolean;
  /** Con qué se sigue si se deja para después; null si es lo único que falta. */
  next: string | null;
  onPick: (r: Replacement) => void;
  onSearch: () => void;
  onLater: () => void;
};

export function BusyButton(props: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const closing =
    <A extends unknown[]>(then: (...a: A) => void) =>
    (...a: A) => {
      setOpen(false);
      then(...a);
    };
  return (
    <View style={{ marginTop: 14, alignItems: 'flex-start' }}>
      <SmallButton icon="rotate" title={t.busy.open} onPress={() => setOpen(true)} />
      {open ? (
        <BusyMenu
          {...props}
          onPick={closing(props.onPick)}
          onSearch={closing(props.onSearch)}
          onLater={closing(props.onLater)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}

const idsOf = (list: ScheduledExercise[]) => list.flatMap((e) => e.options.map((o) => o.exerciseId));

function BusyMenu({
  onClose,
  onPick,
  onSearch,
  onLater,
  started,
  next,
  weights,
  variantId,
  ex,
  others,
  body,
}: Props & { onClose: () => void }) {
  const db = useSQLiteContext();
  const t = useT();
  const [found, setFound] = useState<Replacement[] | null>(null);
  // Solo se busca al abrir: mientras está abierto nada de esto cambia.
  const [asked] = useState(
    started
      ? null
      : {
          variantId,
          options: idsOf([ex]),
          skip: idsOf(others.filter((e) => e !== ex)),
          wanted: { min: ex.repsMin, max: ex.repsMax },
          body,
        },
  );
  useEffect(() => {
    if (!asked) return;
    let alive = true;
    loadReplacements(db, { ...asked, today: localDate(new Date()) }).then((r) => alive && setFound(r));
    return () => {
      alive = false;
    };
  }, [db, asked]);
  return (
    <HoldMenu
      icon="rotate"
      title={t.busy.title}
      note={started ? t.busy.laterOnly : t.busy.note}
      actions={[]}
      onClose={onClose}>
      {started ? null : found?.length ? (
        found.map((r, i) => <Row key={r.id} of={r} weights={weights} first={i === 0} onPress={() => onPick(r)} />)
      ) : (
        <Txt muted style={{ paddingVertical: space.lg, paddingHorizontal: space.xs }}>
          {found ? t.busy.none : t.busy.loading}
        </Txt>
      )}
      {next ? (
        <Action icon="history" title={t.busy.later} note={t.busy.laterNote(next)} first={started} onPress={onLater} />
      ) : null}
      {started ? null : <Action icon="search" title={t.busy.search} onPress={onSearch} />}
    </HoldMenu>
  );
}

function Action({
  icon,
  title,
  note,
  first,
  onPress,
}: {
  icon: IconName;
  title: string;
  note?: string;
  first?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 62,
        paddingVertical: space.sm,
        paddingHorizontal: space.xs,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.tone('#333333'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ width: 52, alignItems: 'center' }}>
        <Icon name={icon} size={26} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        {note ? (
          <Txt variant="small" muted>
            {note}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

function Row({
  of: r,
  weights,
  first,
  onPress,
}: {
  of: Replacement;
  weights: boolean;
  first: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const load = weights ? r.load : null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 76,
        paddingVertical: space.sm + 2,
        paddingHorizontal: space.xs,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.tone('#333333'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      <ExercisePicture of={r.picture} size={52} />
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{r.exerciseName}</Txt>
        <Txt variant="small" muted>
          {load && load.kg > 0 && r.dumbbellPair ? t.busy.each(r.variantName) : r.variantName}
        </Txt>
        {weights && !load ? (
          <Txt variant="small" muted>
            {t.busy.first}
          </Txt>
        ) : null}
      </View>
      {load ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Txt style={{ fontWeight: '700' }}>{startText(r, load, t)}</Txt>
          <Txt variant="small" muted>
            {load.kind === 'aprox' ? t.busy.approx : r.assisted ? t.busy.help : t.busy.last}
          </Txt>
        </View>
      ) : null}
    </Pressable>
  );
}

const startText = (r: Replacement, load: NonNullable<Replacement['load']>, t: Dict) =>
  setText(loadText(load.kg, r.unit, t), r.unit, r.timed ? formatClock(load.reps) : String(load.reps), t, r.timed);

/** «Buscar otro»: la lista completa, en lugar de la hoja. */
export function PickInstead({ name, onPick }: { name: string; onPick: (e: Picked) => void }) {
  const c = useTheme();
  const t = useT();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <ExercisePicker title={t.today.edit.replace(name)} onPick={onPick} />
    </ScrollView>
  );
}
