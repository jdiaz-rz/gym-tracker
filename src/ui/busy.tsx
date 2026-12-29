// «Está ocupada» arriba en la hoja de un ejercicio: dejarlo para después o tres reemplazos para hoy, con el peso con
// que empezar cada uno.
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
import { contentWidth, radius, space, useTheme } from '@/theme';
import { BottomSheet } from '@/ui/bottom-sheet';
import { ExercisePicker } from '@/ui/exercise-picker';
import { ExercisePicture } from '@/ui/exercise-picture';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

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
  const c = useTheme();
  const t = useT();
  const [open, setOpen] = useState(false);
  const closing =
    <A extends unknown[]>(then: (...a: A) => void) =>
    (...a: A) => {
      setOpen(false);
      then(...a);
    };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: 44,
          paddingHorizontal: 14,
          borderRadius: radius.md,
          backgroundColor: c.light ? c.surface : c.panel,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Icon name="rotate" size={22} />
        <Txt style={{ fontWeight: '600' }}>{t.busy.open}</Txt>
      </Pressable>
      {open ? (
        <BusyMenu
          {...props}
          onPick={closing(props.onPick)}
          onSearch={closing(props.onSearch)}
          onLater={closing(props.onLater)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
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
    <BottomSheet title={t.busy.title} note={t.busy.note} onClose={onClose}>
      {next ? <Later note={t.busy.laterNote(next)} onPress={onLater} /> : null}
      {started ? null : (
        <>
          <Txt
            accessibilityRole="header"
            style={{ marginTop: next ? space.xl : 0, marginBottom: space.xs, fontWeight: '600' }}>
            {next ? t.busy.orElse : t.busy.only}
          </Txt>
          {found?.length ? (
            found.map((r, i) => <Row key={r.id} of={r} weights={weights} first={i === 0} onPress={() => onPick(r)} />)
          ) : (
            <Txt muted style={{ paddingVertical: space.lg }}>
              {found ? t.busy.none : t.busy.loading}
            </Txt>
          )}
          <Search onPress={onSearch} />
        </>
      )}
    </BottomSheet>
  );
}

/** Lo primero que se ofrece: no cambia nada de la rutina. */
function Later({ note, onPress }: { note: string; onPress: () => void }) {
  const c = useTheme();
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 72,
        paddingVertical: space.md,
        paddingHorizontal: space.lg,
        borderRadius: radius.lg - 4,
        backgroundColor: c.accent,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.75 : 1,
      })}>
      <Icon name="skip" size={28} color={c.onAccent} mono />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="subheading" style={{ color: c.onAccent }}>
          {t.busy.later}
        </Txt>
        <Txt variant="small" style={{ color: c.onAccentMuted }}>
          {note}
        </Txt>
      </View>
    </Pressable>
  );
}

function Search({ onPress }: { onPress: () => void }) {
  const c = useTheme();
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 60,
        marginBottom: -space.sm,
        borderTopWidth: 1,
        borderTopColor: c.tone('#333333'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ width: PICTURE, alignItems: 'center' }}>
        <Icon name="search" size={26} />
      </View>
      <Txt variant="subheading">{t.busy.search}</Txt>
    </Pressable>
  );
}

const PICTURE = 58;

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
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.tone('#333333'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      <ExercisePicture of={r.picture} size={PICTURE} />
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
          <Txt variant="subheading" style={{ fontSize: 18 }}>
            {startText(r, load, t)}
          </Txt>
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
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ExercisePicker title={t.today.edit.replace(name)} onPick={onPick} />
    </ScrollView>
  );
}
