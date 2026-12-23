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
import { loadText, localDate, shortDate } from '@/domain/logging';
import { type BodyWeight, GOALS, LEVELS, type Profile, SEXES, parseBirthYear, parseBodyWeight } from '@/domain/profile';
import { space, touch, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Button, Card, Chip, Field, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

const SHOWN = 5;
/** Crédito que pide la licencia de los datos de los rangos. */
const RANK_SOURCE = 'https://fitnessvolt.com/strength-standards/';

/** Resumen de una línea para la lista de Ajustes: "72 kg · Ganar músculo · Intermedio". */
export function profileDetail(p: Profile | null, t: Dict): string {
  const parts = p
    ? [
        p.weight ? `${loadText(p.weight.kg, p.unit, t)} ${p.unit}` : null,
        p.goal ? t.profile.goals[p.goal] : null,
        p.level ? t.profile.levels[p.level] : null,
      ].filter((x) => x !== null)
    : [];
  return parts.length ? parts.join(' · ') : t.profile.empty;
}

export function ProfileSection() {
  const c = useTheme();
  const t = useT();
  const k = t.profile;
  const db = useSQLiteContext();
  const [data, setData] = useState<{ profile: Profile; weights: BodyWeight[] } | null>(null);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [all, setAll] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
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
    <View style={{ gap: space.lg }}>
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
      <Txt variant="small" muted>
        {k.privacy}
      </Txt>

      <Card style={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
          <Txt style={{ fontWeight: '700', flexShrink: 1 }}>{k.weight}</Txt>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {(['kg', 'lb'] as const).map((u) => (
              <Chip key={u} label={u} selected={profile.unit === u} onPress={() => act(() => setBodyUnit(db, u))} />
            ))}
          </View>
        </View>
        <Field
          label={k.weightToday(profile.unit)}
          accessibilityLabel={k.weightToday(profile.unit)}
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          keyboardType="decimal-pad"
          placeholder={profile.weight ? loadText(profile.weight.kg, profile.unit, t) : ''}
        />
        <Button title={recent[0]?.date === today ? k.fixToday : k.save} disabled={!text.trim()} onPress={save} />
        {notice ? (
          <Txt variant="small" accessibilityLiveRegion="polite" style={{ color: notice.bad ? c.warning : c.textMuted }}>
            {notice.text}
          </Txt>
        ) : null}
        {recent.length === 0 ? (
          <Txt variant="small" muted>
            {k.noWeights}
          </Txt>
        ) : (
          <View>
            {recent.slice(0, all ? undefined : SHOWN).map((e) => {
              const date = shortDate(e.date, t);
              return (
                <View
                  key={e.date}
                  style={{ borderTopWidth: 1, borderTopColor: c.border, paddingVertical: space.sm, gap: space.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <Txt style={{ fontWeight: '700' }}>{w(e.kg)}</Txt>
                    <Txt variant="small" muted style={{ flex: 1 }}>
                      {/* El año solo si no es el de ahora: en un historial largo la fecha corta se repite. */}
                      {date}
                      {e.date.slice(0, 4) === today.slice(0, 4) ? '' : ` ${e.date.slice(0, 4)}`}
                    </Txt>
                    {removing === e.date ? null : (
                      <SmallButton title={k.remove} label={k.removeA11y(date)} onPress={() => setRemoving(e.date)} />
                    )}
                  </View>
                  {removing === e.date ? (
                    <Confirm
                      text={k.confirmRemove(w(e.kg), date)}
                      yes={k.yesRemove}
                      onYes={() => act(() => deleteBodyWeight(db, e.date)).then(() => setRemoving(null))}
                      onNo={() => setRemoving(null)}
                    />
                  ) : null}
                </View>
              );
            })}
            {recent.length > SHOWN ? (
              <View style={{ flexDirection: 'row' }}>
                <SmallButton title={all ? k.seeLess : k.seeAll(recent.length)} onPress={() => setAll(!all)} />
              </View>
            ) : null}
          </View>
        )}
      </Card>

      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt style={{ fontWeight: '700' }}>{k.goal}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {GOALS.map((g) => (
            <Chip
              key={g}
              label={k.goals[g]}
              selected={profile.goal === g}
              onPress={() => act(() => setGoal(db, profile.goal === g ? null : g))}
            />
          ))}
        </View>
        <Txt style={{ fontWeight: '700' }}>{k.level}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {LEVELS.map((l) => (
            <Chip
              key={l}
              label={k.levels[l]}
              selected={profile.level === l}
              onPress={() => act(() => setLevel(db, profile.level === l ? null : l))}
            />
          ))}
        </View>
        <Txt variant="small" muted>
          {k.usedInAi}
        </Txt>
      </Card>

      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt style={{ fontWeight: '700' }}>{k.compare}</Txt>
        <Txt variant="small" muted>
          {k.compareWhy}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {SEXES.map((s) => (
            <Chip
              key={s}
              label={k.sexes[s]}
              selected={profile.sex === s}
              onPress={() => act(() => setSex(db, profile.sex === s ? null : s))}
            />
          ))}
        </View>
        <Field
          label={k.birthYear}
          accessibilityLabel={k.birthYear}
          value={yearText ?? String(profile.birthYear ?? '')}
          onChangeText={(v) => {
            setYearText(v);
            setYearNotice(null);
          }}
          onSubmitEditing={saveYear}
          keyboardType="number-pad"
          maxLength={4}
        />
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
          <Txt variant="small" style={{ color: c.textFaint, textDecorationLine: 'underline' }}>
            {t.ranks.source}
          </Txt>
        </Pressable>
      </Card>

      {deleting ? (
        <Confirm
          text={k.confirmDelete}
          yes={k.yesDelete}
          onYes={() => act(() => deleteProfile(db), k.deleted).then(() => setDeleting(false))}
          onNo={() => setDeleting(false)}
        />
      ) : (
        <View style={{ flexDirection: 'row' }}>
          <SmallButton title={k.deleteAll} onPress={() => setDeleting(true)} />
        </View>
      )}
    </View>
  );
}
