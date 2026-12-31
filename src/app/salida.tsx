// Anotar una salida a mano o corregirla. `deporte` para una nueva; `id` para una guardada.
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { addOuting, deleteOuting, getOuting, updateOuting } from '@/db/outings';
import { localDate } from '@/domain/logging';
import { type OutingDraft, draftOf, readOuting, speedText } from '@/domain/outings';
import { OUTING_SPORTS, outingSport } from '@/domain/sports';
import { addDays } from '@/domain/week';
import { contentWidth, radius, space, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { Confirm } from '@/ui/confirm';
import { DayPicker } from '@/ui/discomfort-ui';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { BigNumberField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { TextButton, Wide } from '@/ui/pieces';
import { syncReminders } from '@/ui/plan-reminders';
import { Button, Card, SectionLabel, Txt, ScreenTitle, withTypeface } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RouteFileRow } from '@/ui/route-file-parts';
import { useBusy } from '@/ui/use-busy';
import { OutingWatchCard } from '@/ui/watch-outing';
import { useFail } from '@/ui/use-fail';

const finish = () => (router.canGoBack() ? router.back() : router.replace('/registrar'));

export default function OutingScreen() {
  const { id, deporte } = useLocalSearchParams<{ id?: string; deporte?: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.sports.form;
  const [today] = useState(() => localDate(new Date()));
  const [sport, setSport] = useState(() => (id ? null : outingSport(deporte)));
  /** El que tiene guardado: al corregir se puede pasar a otro. */
  const [savedSport, setSavedSport] = useState(sport);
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
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useBusy();
  const moved = sport?.id !== savedSport?.id;
  const changed =
    moved || (Object.keys(draft) as (keyof OutingDraft)[]).some((f) => draft[f].trim() !== before[f].trim());
  const guard = useLeaveGuard(changed);

  const fail = useFail();
  useEffect(() => {
    if (!id) return;
    let alive = true;
    getOuting(db, id)
      .then((o) => {
        if (!alive) return;
        if (o) {
          const saved = draftOf(o, t);
          setSport(outingSport(o.sport));
          setSavedSport(outingSport(o.sport));
          setBefore(saved);
          setDraft(saved);
        }
        setLoading(false);
      })
      .catch(fail);
    return () => {
      alive = false;
    };
    // Los textos no cambian con esta pantalla abierta; si entraran aquí, borrarían lo escrito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, id, fail]);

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
    if (!read.ok) return;
    setBusy(true);
    if (id) await updateOuting(db, id, sport.id, read.values);
    else await addOuting(db, sport.id, read.values);
    syncReminders(db);
    guard.leave(finish);
  };
  const remove = async () => {
    if (!id) return;
    setBusy(true);
    await deleteOuting(db, id);
    syncReminders(db);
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
      style={[
        withTypeface(field === 'climb' ? styles.small : styles.box, 600, 112),
        { color: c.text, backgroundColor: c.surfaceRaised },
      ]}
    />
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      {title}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <ScreenTitle room={230} style={{ flex: 1 }}>
          {(id ? k.editTitle : k.newTitle).replace(' ', '\n')}
        </ScreenTitle>
        <View accessible accessibilityRole="image" accessibilityLabel={t.sports.names[sport.id]}>
          <Icon name={sport.icon} size={72} />
        </View>
      </View>

      <View style={{ marginTop: 18, gap: space.sm }}>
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
            <View
              style={{
                marginTop: 2,
                paddingTop: 14,
                borderTopWidth: 1,
                borderTopColor: c.border,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
              }}>
              <Icon name="pace" size={26} />
              <Txt style={{ flex: 1 }}>{sport.speed === 'ritmo' ? k.pace : k.speed}</Txt>
              <Txt variant="heading">{speed}</Txt>
            </View>
          ) : null}
        </Card>
        {sport.climb ? (
          <Card style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name="climb" size={28} />
            <View style={{ flex: 1 }}>
              <Txt variant="subheading">{k.climb}</Txt>
              <Txt variant="small" muted>
                {k.optional}
              </Txt>
            </View>
            <View style={{ width: 116 }}>{box('climb', k.climb, '—')}</View>
          </Card>
        ) : null}
      </View>

      {id ? <OutingWatchCard id={id} style={{ marginTop: space.sm }} /> : null}
      <RouteFileRow id={id} sport={sport.id} style={{ marginTop: space.sm }} />
      {id ? (
        <>
          <SectionLabel>{k.sport}</SectionLabel>
          <Segments
            options={OUTING_SPORTS.map((s) => ({ value: s.id, label: t.sports.names[s.id] }))}
            value={sport.id}
            onChange={(next) => setSport(outingSport(next))}
          />
          {moved ? (
            <Txt variant="small" muted style={{ marginTop: space.sm, marginHorizontal: space.md }}>
              {k.sportNote(t.sports.names[sport.id])}
            </Txt>
          ) : null}
        </>
      ) : null}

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

      <Wide style={{ marginTop: space.xl, gap: space.sm }}>
        {problem ? (
          <Txt variant="small" muted style={{ marginHorizontal: space.md }}>
            {problem}
          </Txt>
        ) : null}
        <Button title={id ? k.saveEdit : k.save} disabled={busy || !read.ok} onPress={save} />
        {id && !removing ? <TextButton title={k.remove} onPress={() => setRemoving(true)} /> : null}
      </Wide>
      {removing ? (
        <Wide style={{ marginTop: space.md }}>
          <Confirm
            text={k.removeAsk}
            note={k.removeNote}
            yes={k.removeYes}
            onYes={remove}
            onNo={() => setRemoving(false)}
          />
        </Wide>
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
    minHeight: 66,
    borderRadius: radius.md,
    fontSize: 28,
    textAlign: 'center',
  },
  small: {
    minHeight: 56,
    borderRadius: radius.md,
    fontSize: 22,
    textAlign: 'center',
  },
});
