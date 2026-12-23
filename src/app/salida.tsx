// Anotar una salida a mano o corregirla. `deporte` para una nueva; `id` para una guardada.
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { addOuting, deleteOuting, getOuting, updateOuting } from '@/db/outings';
import { localDate } from '@/domain/logging';
import { type OutingDraft, draftOf, readOuting, speedText } from '@/domain/outings';
import { outingSport } from '@/domain/sports';
import { addDays } from '@/domain/week';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { Confirm } from '@/ui/confirm';
import { DayPicker } from '@/ui/discomfort-ui';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { BigNumberField } from '@/ui/fields';
import { Button, Card, SectionLabel, Txt, ScreenTitle, withTypeface } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

const finish = () => (router.canGoBack() ? router.back() : router.replace('/registrar'));

export default function OutingScreen() {
  const { id, deporte } = useLocalSearchParams<{ id?: string; deporte?: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.sports.form;
  const [today] = useState(() => localDate(new Date()));
  const [sport, setSport] = useState(() => (id ? null : outingSport(deporte)));
  const [loading, setLoading] = useState(id !== undefined);
  const [before, setBefore] = useState<OutingDraft>({
    date: today,
    km: '',
    hours: '',
    minutes: '',
    seconds: '',
    climb: '',
  });
  const [draft, setDraft] = useState(before);
  const [tried, setTried] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const changed = (Object.keys(draft) as (keyof OutingDraft)[]).some((f) => draft[f].trim() !== before[f].trim());
  const guard = useLeaveGuard(changed);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    getOuting(db, id).then((o) => {
      if (!alive) return;
      if (o) {
        const saved = draftOf(o, t);
        setSport(outingSport(o.sport));
        setBefore(saved);
        setDraft(saved);
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
    // Los textos no cambian con esta pantalla abierta; si entraran aquí, borrarían lo escrito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id]);

  const title = <Stack.Screen options={{ title: id ? k.editTitle : k.newTitle }} />;
  if (!sport) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        {title}
        <Txt muted>{loading ? t.today.screen.loading : k.missing}</Txt>
      </View>
    );
  }

  const read = readOuting(draft, sport);
  const problem = read.ok ? null : k.problems[read.problem];
  const speed = read.ok ? speedText(read.values, sport, t) : null;
  const set = (field: keyof OutingDraft) => (value: string) => setDraft((d) => ({ ...d, [field]: value }));

  const save = async () => {
    setTried(true);
    if (!read.ok) return;
    setBusy(true);
    if (id) await updateOuting(db, id, read.values);
    else await addOuting(db, sport.id, read.values);
    guard.leave(finish);
  };
  const remove = async () => {
    if (!id) return;
    setBusy(true);
    await deleteOuting(db, id);
    guard.leave(finish);
  };

  const box = (field: 'hours' | 'minutes' | 'seconds' | 'climb', label: string, placeholder: string) => (
    <CenteredInput
      value={draft[field]}
      onChangeText={set(field)}
      placeholder={placeholder}
      placeholderTextColor={c.textFaint}
      keyboardType="number-pad"
      returnKeyType="done"
      selectTextOnFocus
      maxLength={field === 'climb' ? 5 : 3}
      accessibilityLabel={label}
      style={[withTypeface(styles.box, 600, 112), { color: c.text, backgroundColor: c.surfaceRaised }]}
    />
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}
      keyboardShouldPersistTaps="handled">
      {title}
      <ScreenTitle>{id ? k.editTitle : k.newTitle}</ScreenTitle>
      <Txt muted style={{ marginTop: space.sm }}>
        {t.sports.names[sport.id]}
      </Txt>

      <View style={{ marginTop: space.xl, gap: space.sm }}>
        {sport.distance ? (
          <Card style={{ padding: space.lg, gap: space.xs }}>
            <Txt variant="subheading">{k.distance}</Txt>
            <BigNumberField
              value={draft.km}
              onChangeText={set('km')}
              placeholder="0"
              keyboardType="decimal-pad"
              returnKeyType="done"
              selectTextOnFocus
              maxLength={7}
              accessibilityLabel={k.distance}
            />
          </Card>
        ) : null}
        <Card style={{ padding: space.lg, gap: space.md }}>
          <Txt variant="subheading">{k.time}</Txt>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {(['hours', 'minutes', 'seconds'] as const).map((f) => (
              <View key={f} style={{ flex: 1, gap: space.xs }}>
                {box(f, k[f], '0')}
                <Txt variant="small" muted style={{ textAlign: 'center' }}>
                  {k[f]}
                </Txt>
              </View>
            ))}
          </View>
          {speed ? (
            <Txt>
              {sport.speed === 'ritmo' ? k.pace : k.speed}: <Txt style={{ fontWeight: '600' }}>{speed}</Txt>
            </Txt>
          ) : null}
        </Card>
        {sport.climb ? (
          <Card style={{ padding: space.lg, gap: space.md }}>
            <Txt variant="subheading">{k.climb}</Txt>
            {box('climb', k.climb, '—')}
          </Card>
        ) : null}
      </View>

      <SectionLabel>{k.day}</SectionLabel>
      <DayPicker
        value={draft.date}
        base={today}
        max={today}
        quick={[
          { label: t.discomfort.form.today, value: today },
          { label: k.yesterday, value: addDays(today, -1) },
        ]}
        onChange={(d) => d && set('date')(d)}
      />

      <View style={{ marginTop: space.xl, gap: space.sm }}>
        {tried && problem ? (
          <Txt variant="small" style={{ color: c.warning }}>
            {problem}
          </Txt>
        ) : null}
        <Button title={k.save} disabled={busy} onPress={save} />
        {id && !removing ? (
          <Button title={k.remove} kind="secondary" disabled={busy} onPress={() => setRemoving(true)} />
        ) : null}
      </View>
      {removing ? (
        <View style={{ marginTop: space.lg }}>
          <Confirm text={k.removeAsk} yes={k.removeYes} onYes={remove} onNo={() => setRemoving(false)} />
        </View>
      ) : null}

      <LeaveDialog
        visible={guard.asking}
        problem={problem}
        busy={busy}
        onSave={save}
        onDiscard={() => guard.leave(finish)}
        onStay={guard.stay}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: touch + space.sm,
    borderRadius: radius.md,
    fontSize: 24,
    textAlign: 'center',
  },
});
