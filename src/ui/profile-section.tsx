// Ajustes > Perfil: anotar y corregir el peso corporal, objetivo, nivel, con quién comparar la fuerza y borrarlo todo.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { type Dict } from '@/i18n/es';
import { useT } from '@/i18n';
import {
  deleteBodyWeight,
  deleteProfile,
  getProfile,
  listBodyWeights,
  logBodyWeight,
  setBirthYear,
  setBodyUnit,
  setGoal,
  setLevel,
  setSex,
} from '@/db/profile';
import { loadText, localDate } from '@/domain/logging';
import { type BodyWeight, GOALS, LEVELS, type Profile, SEXES, parseBirthYear, parseBodyWeight } from '@/domain/profile';
import { space, touch, useTheme } from '@/theme';
import { CompareChoice } from '@/ui/compare-choice';
import { Confirm } from '@/ui/confirm';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Icon, type IconName } from '@/ui/icon';
import { ShortField } from '@/ui/fields';
import { Button, Card, Segments, Txt } from '@/ui/primitives';
import { Choice } from '@/ui/setting-rows';
import { WeightLog } from '@/ui/weight-log';

const GOAL_ICONS: Record<(typeof GOALS)[number], IconName> = { fuerza: 'plates', musculo: 'muscle', forma: 'fit' };
/** Crédito que pide la licencia de los datos de los rangos. */
const RANK_SOURCE = 'https://fitnessvolt.com/strength-standards/';

/** Resumen de una línea para la lista de Ajustes: "72 kg, Ganar músculo, Intermedio". */
export function profileDetail(p: Profile | null, t: Dict): string {
  const parts = p
    ? [
        p.weight ? `${loadText(p.weight.kg, p.unit, t)} ${p.unit}` : null,
        p.goal ? t.profile.goals[p.goal] : null,
        p.level ? t.profile.levels[p.level] : null,
      ].filter((x) => x !== null)
    : [];
  return parts.length ? parts.join(', ') : t.profile.empty;
}

export function ProfileSection() {
  const c = useTheme();
  const t = useT();
  const k = t.profile;
  const db = useSQLiteContext();
  const [data, setData] = useState<{ profile: Profile; weights: BodyWeight[] } | null>(null);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const today = localDate(new Date());
  const thisYear = Number(today.slice(0, 4));
  // null: sin tocar, se muestra el guardado.
  const [yearText, setYearText] = useState<string | null>(null);
  const [yearNotice, setYearNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const yearChanged = yearText !== null && yearText.trim() !== String(data?.profile.birthYear ?? '');
  const guard = useLeaveGuard(text.trim() !== '' || yearChanged);

  const load = useCallback(
    () => Promise.all([getProfile(db), listBodyWeights(db)]).then(([profile, weights]) => ({ profile, weights })),
    [db],
  );
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load().then((d) => alive && setData(d));
      return () => {
        alive = false;
      };
    }, [load]),
  );
  if (!data) return null;

  const { profile } = data;
  const recent = [...data.weights].reverse();
  const w = (kg: number) => `${loadText(kg, profile.unit, t)} ${profile.unit}`;
  const act = async (fn: () => Promise<void>, message: string | null = null) => {
    await fn();
    setData(await load());
    setNotice(message ? { text: message } : null);
  };
  const save = async () => {
    const kg = parseBodyWeight(text, profile.unit);
    if (kg === null) return setNotice({ text: k.invalid, bad: true });
    setText('');
    await act(() => logBodyWeight(db, localDate(new Date()), kg), k.saved(w(kg)));
  };

  const yearOk = !yearText?.trim() || parseBirthYear(yearText, thisYear) !== null;
  const saveYear = async () => {
    if (!yearOk) return setYearNotice({ text: k.yearInvalid, bad: true });
    await act(() => setBirthYear(db, parseBirthYear(yearText, thisYear)));
    setYearNotice({ text: yearText?.trim() ? k.yearSaved : k.yearRemoved });
    setYearText(null);
  };

  return (
    <View style={{ gap: space.sm }}>
      <LeaveDialog
        visible={guard.asking}
        problem={
          text.trim() !== '' && parseBodyWeight(text, profile.unit) === null
            ? k.invalid
            : yearChanged && !yearOk
              ? k.yearInvalid
              : null
        }
        onSave={async () => {
          if (text.trim() !== '') await save();
          if (yearChanged) await saveYear();
          guard.leave(() => {});
        }}
        onDiscard={() => guard.leave(() => {})}
        onStay={guard.stay}
      />
      <Txt muted style={{ marginBottom: space.md }}>
        {k.intro}
      </Txt>

      <WeightLog
        unit={profile.unit}
        weights={recent}
        today={today}
        text={text}
        notice={notice}
        onText={setText}
        onUnit={(u) => act(() => setBodyUnit(db, u))}
        onSave={save}
        onRemove={(date) => act(() => deleteBodyWeight(db, date))}
      />

      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt variant="subheading">{k.goal}</Txt>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {GOALS.map((g) => (
            <View key={g} style={{ flex: 1 }}>
              <Choice
                minHeight={104}
                selected={profile.goal === g}
                onPress={() => act(() => setGoal(db, profile.goal === g ? null : g))}>
                {(ink) => (
                  <>
                    <Icon name={GOAL_ICONS[g]} size={30} color={ink.text} />
                    <Txt variant="small" style={{ fontWeight: '600', color: ink.text }}>
                      {k.goals[g]}
                    </Txt>
                  </>
                )}
              </Choice>
            </View>
          ))}
        </View>
        <Txt variant="subheading" style={{ marginTop: space.md }}>
          {k.level}
        </Txt>
        <Segments
          options={LEVELS.map((l) => ({ value: l, label: k.levels[l] }))}
          value={profile.level}
          onChange={(l) => act(() => setLevel(db, profile.level === l ? null : l))}
        />
        <Txt variant="small" muted>
          {k.usedInAi}
        </Txt>
      </Card>

      <Card style={{ padding: space.lg, gap: space.md }}>
        <View style={{ gap: space.xs }}>
          <Txt variant="subheading">{k.compare}</Txt>
          <Txt variant="small" muted>
            {k.compareWhy}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {SEXES.map((s) => (
            <CompareChoice
              key={s}
              sex={s}
              label={k.sexes[s]}
              selected={profile.sex === s}
              onPress={() => act(() => setSex(db, profile.sex === s ? null : s))}
            />
          ))}
        </View>
        <View
          style={{
            minHeight: 64,
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: c.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
          }}>
          <Txt variant="subheading" style={{ flex: 1 }}>
            {k.birthYear}
          </Txt>
          <View style={{ width: 96 }}>
            <ShortField
              accessibilityLabel={k.birthYear}
              placeholder={k.year}
              value={yearText ?? String(profile.birthYear ?? '')}
              onChangeText={(v) => {
                setYearText(v);
                setYearNotice(null);
              }}
              onSubmitEditing={saveYear}
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>
        </View>
        {yearChanged ? <Button title={k.saveYear} onPress={saveYear} /> : null}
        {yearNotice ? (
          <Txt
            variant="small"
            accessibilityLiveRegion="polite"
            style={{ color: yearNotice.bad ? c.warning : c.textMuted }}>
            {yearNotice.text}
          </Txt>
        ) : null}
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(RANK_SOURCE)} style={{ minHeight: touch }}>
          <Txt muted style={{ fontSize: 13, lineHeight: 18, textDecorationLine: 'underline' }}>
            {t.ranks.source}
          </Txt>
        </Pressable>
      </Card>

      <View style={{ marginTop: space.sm, marginHorizontal: deleting ? 0 : -space.md }}>
        {deleting ? (
          <Confirm
            text={k.confirmDelete}
            yes={k.yesDelete}
            onYes={() => act(() => deleteProfile(db), k.deleted).then(() => setDeleting(false))}
            onNo={() => setDeleting(false)}
          />
        ) : (
          <Button kind="secondary" title={k.deleteAll} onPress={() => setDeleting(true)} />
        )}
      </View>
      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {k.privacy}
      </Txt>
    </View>
  );
}
