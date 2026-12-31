// Anotar o corregir una molestia. `id` para editar; `ejercicio` si se abre desde la hoja de un ejercicio.
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { type ExerciseSummary, listExercises } from '@/db/catalog';
import { listDiscomforts, listOverrides, saveDiscomfort, setOverride } from '@/db/discomfort';
import { MUSCLES } from '@/domain/anatomy';
import { type BodyPart, JOINTS, PART_MUSCLES, type Side, hasSide, partsOf } from '@/domain/body-parts';
import { jointSpots, partAt } from '@/domain/body-spots';
import { type Discomfort, type Override, adviceFor, affects } from '@/domain/discomfort';
import { localDate } from '@/domain/logging';
import { addDays } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyPanel } from '@/ui/body-panel';
import { useFigureSex } from '@/ui/current-figure';
import { DayPicker, LevelPicker } from '@/ui/discomfort-ui';
import { ExercisePicker } from '@/ui/exercise-picker';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Field } from '@/ui/fields';
import { Wide } from '@/ui/pieces';
import { Button, SectionLabel, Txt, SmallButton, ScreenTitle } from '@/ui/primitives';
import { askHealth } from '@/ui/privacy-gate';
import { Chip, Segments } from '@/ui/segments';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';

const finish = () =>
  router.canGoBack()
    ? router.back()
    : router.replace({ pathname: '/ajuste/[seccion]', params: { seccion: 'molestias' } });

/** En el orden en que se ven de frente. */
const SIDES_SHOWN: readonly Side[] = ['derecha', 'izquierda', 'ambas'];

type Data = { exercises: ExerciseSummary[]; overrides: Override[]; saved: Discomfort | null };

export default function DiscomfortScreen() {
  const { id, ejercicio } = useLocalSearchParams<{ id?: string; ejercicio?: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.discomfort.form;
  const today = localDate(new Date());
  const [data, setData] = useState<Data | null>(null);
  const [part, setPart] = useState<BodyPart | null>(null);
  const [side, setSide] = useState<Side | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [since, setSince] = useState(today);
  const [note, setNote] = useState('');
  const [picking, setPicking] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useBusy();
  const [openedOn] = useState(today);
  const before = data?.saved ?? { part: null, side: null, level: null, since: openedOn, note: '' };
  const changed =
    data !== null &&
    (part !== before.part ||
      side !== before.side ||
      level !== before.level ||
      since !== before.since ||
      note.trim() !== before.note.trim());
  const sex = useFigureSex();
  const guard = useLeaveGuard(changed, picking ? () => setPicking(false) : null);

  const fail = useFail();
  useEffect(() => {
    let alive = true;
    (async () => {
      const [exercises, overrides, all] = await Promise.all([
        listExercises(db),
        listOverrides(db),
        listDiscomforts(db),
      ]);
      const saved = all.find((d) => d.id === id) ?? null;
      if (!alive) return;
      setData({ exercises, overrides, saved });
      if (saved) {
        setPart(saved.part);
        setSide(saved.side);
        setLevel(saved.level);
        setSince(saved.since);
        setNote(saved.note);
      }
    })().catch(fail);
    return () => {
      alive = false;
    };
  }, [db, id, fail]);

  const title = <Stack.Screen options={{ title: id ? k.editTitle : k.newTitle }} />;
  if (!data || (id && !data.saved)) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        {title}
        <Txt muted>{data ? k.missing : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const override = async (exerciseId: string, bothers: boolean | null) => {
    if (!id) return;
    await setOverride(db, id, exerciseId, bothers);
    setData({ ...data, overrides: await listOverrides(db) });
  };

  if (picking) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        {title}
        <ExercisePicker
          title={k.whichExercise}
          onPick={async (e) => {
            setPicking(false);
            await override(e.id, true);
          }}
        />
      </ScrollView>
    );
  }

  const from = data.exercises.find((e) => e.id === ejercicio);
  // Desde un ejercicio se ofrecen primero las partes que más carga.
  const likely = from ? partsOf(from) : [];
  const chips = (parts: readonly BodyPart[]) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {parts.map((p) => (
        <Chip key={p} label={t.discomfort.part(p)} selected={p === part} onPress={() => setPart(p)} />
      ))}
    </View>
  );
  const draft = part && data.saved ? { ...data.saved, part } : null;
  const warned = draft
    ? data.exercises
        .filter(
          (e) =>
            partsOf(e).includes(draft.part) ||
            data.overrides.some((o) => o.discomfortId === draft.id && o.exerciseId === e.id),
        )
        .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    : [];

  const save = async () => {
    if (!part || level === null) return;
    if (!(await askHealth(db))) return guard.stay();
    setBusy(true);
    const key = await saveDiscomfort(db, { part, side, level, since, note }, today, id);
    // Si se anotó desde un ejercicio que la app no relaciona con esa parte, también avisa en ese.
    if (!id && from && !partsOf(from).includes(part)) await setOverride(db, key, from.id, true);
    guard.leave(finish);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      {title}
      <ScreenTitle>{id ? k.editTitle : k.newTitle}</ScreenTitle>
      <Txt muted style={{ marginTop: space.sm }}>
        {k.where}
      </Txt>
      <View style={{ marginTop: 18 }}>
        <BodyPanel
          muscle={MUSCLES.find((m) => m === part) ?? null}
          spots={part ? jointSpots(part, side, sex) : []}
          text={part ? t.discomfort.part(part, hasSide(part) ? side : null) : k.pickPart}
          width={112}
          onTouch={(spot) => {
            const hit = partAt(spot, sex);
            if (!hit) return;
            setPart(hit.part);
            setSide(hit.side);
          }}>
          {part && hasSide(part) ? (
            <View style={{ marginTop: 14 }}>
              <Segments
                options={SIDES_SHOWN.map((s) => ({ value: s, label: k.sides[s] }))}
                value={side}
                onChange={(s) => setSide(s === side ? null : s)}
              />
            </View>
          ) : null}
        </BodyPanel>
      </View>
      {from && !showAll ? (
        <>
          <SectionLabel>{k.likely(from.name)}</SectionLabel>
          {chips(likely)}
          <View style={{ flexDirection: 'row', marginTop: space.sm }}>
            <SmallButton title={k.others} onPress={() => setShowAll(true)} />
          </View>
        </>
      ) : (
        <>
          <SectionLabel>{k.joints}</SectionLabel>
          {chips(JOINTS)}
          <SectionLabel>{k.muscles}</SectionLabel>
          {chips(PART_MUSCLES)}
        </>
      )}

      <SectionLabel>{k.howMuch}</SectionLabel>
      <LevelPicker value={level} onChange={setLevel} />
      <Txt variant="small" muted style={{ marginTop: space.sm }}>
        {level === null ? k.scale : t.discomfort.advice[adviceFor(level)]}
      </Txt>

      <SectionLabel>{k.sinceWhen}</SectionLabel>
      <DayPicker
        value={since}
        base={today}
        max={today}
        quick={[
          { label: k.today, value: today },
          { label: k.weekAgo, value: addDays(today, -7) },
          { label: k.twoWeeksAgo, value: addDays(today, -14) },
          { label: k.monthAgo, value: addDays(today, -30) },
        ]}
        onChange={(d) => d && setSince(d)}
      />

      <SectionLabel>{k.note}</SectionLabel>
      <Field wide value={note} onChangeText={setNote} placeholder={k.notePlaceholder} accessibilityLabel={k.note} />

      <Wide style={{ marginTop: space.xl }}>
        <Button title={k.save} disabled={!part || level === null || busy} onPress={save} />
      </Wide>

      <LeaveDialog
        visible={guard.asking}
        problem={part && level !== null ? null : t.common.leave.incomplete}
        busy={busy}
        onSave={save}
        onDiscard={() => guard.leave(finish)}
        onStay={guard.stay}
      />

      {draft ? (
        <>
          <SectionLabel>{k.exercises}</SectionLabel>
          <Txt variant="small" muted style={{ marginBottom: space.sm }}>
            {k.exercisesHint}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {warned.map((e) => {
              const on = affects(draft, e, data.overrides);
              const byDefault = partsOf(e).includes(draft.part);
              return (
                <Chip
                  key={e.id}
                  label={e.name}
                  selected={on}
                  onPress={() => override(e.id, !on === byDefault ? null : !on)}
                />
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', marginTop: space.md }}>
            <SmallButton title={k.addExercise} icon="add" onPress={() => setPicking(true)} />
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}
