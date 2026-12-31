// Anotar lo que dijo un profesional: no entrenar un músculo, no hacer un ejercicio, un peso máximo o una nota.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { getExercise } from '@/db/catalog';
import { type IndicationInput, addIndication } from '@/db/discomfort';
import { MUSCLES, type Muscle } from '@/domain/anatomy';
import type { Indication } from '@/domain/discomfort';
import { loadText, localDate, parseLoad, stepText } from '@/domain/logging';
import { type WeightUnit, toKg } from '@/domain/units';
import { addDays } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyPanel } from '@/ui/body-panel';
import { DayPicker } from '@/ui/discomfort-ui';
import { ExercisePicker } from '@/ui/exercise-picker';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { BigStepField, Field } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, SectionLabel, SmallButton, Txt } from '@/ui/primitives';
import { askHealth } from '@/ui/privacy-gate';
import { Chip, Segments } from '@/ui/segments';
import { useBusy } from '@/ui/use-busy';

/** Lo que mueven − y +. */
const STEP = 2.5;

const KINDS: Indication['kind'][] = ['no_musculo', 'no_ejercicio', 'tope', 'nota'];

const finish = () =>
  router.canGoBack()
    ? router.back()
    : router.replace({ pathname: '/ajuste/[seccion]', params: { seccion: 'molestias' } });

export default function IndicationScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.discomfort.indication;
  const today = localDate(new Date());
  const [kind, setKind] = useState<Indication['kind']>('no_musculo');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [exercise, setExercise] = useState<{ id: string; name: string } | null>(null);
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [weight, setWeight] = useState('');
  const [text, setText] = useState('');
  const [until, setUntil] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useBusy();
  const changed = muscle !== null || exercise !== null || until !== null || weight.trim() !== '' || text.trim() !== '';
  const guard = useLeaveGuard(changed, picking ? () => setPicking(false) : null);

  if (picking) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <ExercisePicker
          title={k.whichExercise}
          onPick={async (e) => {
            setPicking(false);
            setExercise(e);
            // La unidad en que ya anota ese ejercicio.
            const found = await getExercise(db, e.id);
            const v = found?.variants.find((x) => x.isDefault) ?? found?.variants[0];
            if (v) setUnit(v.unit);
          }}
        />
      </ScrollView>
    );
  }

  const value = parseLoad(weight);
  const build = (): IndicationInput | null => {
    switch (kind) {
      case 'no_musculo':
        return muscle && { kind, muscle, until };
      case 'no_ejercicio':
        return exercise && { kind, exerciseId: exercise.id, until };
      case 'tope':
        return exercise && value ? { kind, exerciseId: exercise.id, maxKg: toKg(value, unit), unit, until } : null;
      default:
        return text.trim() ? { kind, text, until } : null;
    }
  };
  const input = build();
  const save = async () => {
    if (!input) return;
    if (!(await askHealth(db))) return guard.stay();
    setBusy(true);
    await addIndication(db, input);
    guard.leave(finish);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <ScreenTitle>{t.titles.indication}</ScreenTitle>
      <Txt muted style={{ marginTop: 10 }}>
        {k.subtitle}
      </Txt>
      <View style={{ marginTop: space.lg, flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {KINDS.map((x) => (
          <Chip key={x} label={k.kinds[x]} selected={x === kind} onPress={() => setKind(x)} />
        ))}
      </View>

      {kind === 'no_musculo' ? (
        <>
          <SectionLabel>{k.whichMuscle}</SectionLabel>
          <View style={{ marginBottom: space.lg }}>
            <BodyPanel
              muscle={muscle}
              text={muscle ? t.labels.muscles[muscle] : k.pickMuscle}
              width={96}
              onTouch={(_, m) => m && setMuscle(m)}
            />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {MUSCLES.map((m) => (
              <Chip key={m} label={t.labels.muscles[m]} selected={m === muscle} onPress={() => setMuscle(m)} />
            ))}
          </View>
        </>
      ) : null}

      {kind === 'no_ejercicio' || kind === 'tope' ? (
        <>
          <SectionLabel>{k.whichExercise}</SectionLabel>
          {exercise ? (
            <Card
              style={{
                borderRadius: 16,
                paddingVertical: 10,
                paddingLeft: space.lg,
                paddingRight: space.sm,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
              }}>
              <Txt variant="subheading" style={{ flex: 1 }}>
                {exercise.name}
              </Txt>
              <SmallButton title={k.change} onPress={() => setPicking(true)} />
            </Card>
          ) : (
            <Wide>
              <Button kind="secondary" icon="search" title={k.choose} onPress={() => setPicking(true)} />
            </Wide>
          )}
        </>
      ) : null}

      {kind === 'tope' ? (
        <>
          <SectionLabel>{k.maxWeight}</SectionLabel>
          <Card style={{ paddingTop: 14, paddingBottom: space.lg, paddingHorizontal: space.lg, gap: space.md }}>
            <BigStepField
              plain
              value={weight}
              onChangeText={setWeight}
              less={k.lessWeight}
              more={k.moreWeight}
              onStep={(sign) => setWeight(stepText(weight, null, sign * STEP, 0, t))}
              keyboardType="decimal-pad"
              placeholder="0"
              accessibilityLabel={`${k.maxWeight} (${unit})`}
            />
            <Segments
              options={[
                { value: 'kg', label: 'kg' },
                { value: 'lb', label: 'lb' },
              ]}
              value={unit}
              onChange={setUnit}
            />
            <Txt variant="small" muted>
              {k.maxHint}
            </Txt>
          </Card>
        </>
      ) : null}

      {kind === 'nota' ? (
        <>
          <SectionLabel>{k.text}</SectionLabel>
          <Field
            wide
            value={text}
            onChangeText={setText}
            placeholder={k.textPlaceholder}
            accessibilityLabel={k.text}
            multiline
          />
        </>
      ) : null}

      <SectionLabel>{k.until}</SectionLabel>
      <DayPicker
        value={until}
        base={today}
        min={today}
        emptyLabel={k.noDate}
        quick={[
          { label: k.noDate, value: null },
          { label: k.week, value: addDays(today, 7) },
          { label: k.twoWeeks, value: addDays(today, 14) },
          { label: k.month, value: addDays(today, 30) },
        ]}
        onChange={setUntil}
      />

      {input ? <Preview input={input} exercise={exercise?.name ?? ''} /> : null}

      <Wide style={{ marginTop: 26 }}>
        <Button title={k.save} disabled={!input || busy} onPress={save} />
      </Wide>

      <LeaveDialog
        visible={guard.asking}
        problem={input ? null : t.common.leave.incomplete}
        busy={busy}
        onSave={save}
        onDiscard={() => guard.leave(finish)}
        onStay={guard.stay}
      />
    </ScrollView>
  );
}

/** Cómo se va a ver en Hoy y al anotar, antes de guardarla. */
function Preview({ input, exercise }: { input: IndicationInput; exercise: string }) {
  const t = useT();
  const k = t.discomfort.indication;
  const note = input.kind === 'nota';
  return (
    <Card style={{ marginTop: 22, padding: space.lg, gap: 10 }}>
      <Txt variant="small" muted>
        {note ? k.previewNote : k.preview}
      </Txt>
      {note ? (
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <Icon name="indication" size={28} />
          <View style={{ flex: 1 }}>
            <Txt variant="small" muted>
              {k.todayTitle}
            </Txt>
            <Txt style={{ fontWeight: '600' }}>{input.text.trim()}</Txt>
          </View>
        </View>
      ) : (
        <View style={{ gap: space.xs }}>
          <Txt variant="subheading">
            {input.kind === 'no_musculo' ? k.muscleExercises(t.labels.muscles[input.muscle]) : exercise}
          </Txt>
          <Warning>
            {input.kind === 'tope' ? k.capLine(`${loadText(input.maxKg, input.unit, t)} ${input.unit}`) : k.stop}
          </Warning>
        </View>
      )}
    </Card>
  );
}
