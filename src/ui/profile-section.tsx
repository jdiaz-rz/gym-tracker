// Ajustes > Perfil: anotar y corregir el peso corporal, objetivo, nivel, con quién comparar la fuerza y borrarlo todo.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { type Dict } from '@/i18n/es';
import { useT } from '@/i18n';
import {
  deleteBodyWeight,
  deleteProfile,
  getProfile,
  listBodyWeights,
  logBodyWeight,
  setBirthDate,
  setBodyUnit,
} from '@/db/profile';
import { loadText, localDate } from '@/domain/logging';
import {
  type BodyWeight,
  type DateText,
  type Profile,
  dateText,
  parseBirthDate,
  parseBodyWeight,
} from '@/domain/profile';
import { space } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { setFigure } from '@/ui/current-figure';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Button, Txt } from '@/ui/primitives';
import { askHealth } from '@/ui/privacy-gate';
import { CompareCard, GoalCard } from '@/ui/profile-cards';
import { WeightLog } from '@/ui/weight-log';
import { useFail } from '@/ui/use-fail';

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
  const t = useT();
  const k = t.profile;
  const db = useSQLiteContext();
  const [data, setData] = useState<{ profile: Profile; weights: BodyWeight[] } | null>(null);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const today = localDate(new Date());
  // null: sin tocar, se muestra el guardado.
  const [birth, setBirth] = useState<DateText | null>(null);
  const [birthNotice, setBirthNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const savedBirth = dateText(data?.profile.birthDate ?? null);
  const birthShown = birth ?? savedBirth;
  const birthEmpty = !Object.values(birthShown).some((v) => v.trim());
  const birthChanged =
    birth !== null && (['day', 'month', 'year'] as const).some((p) => birth[p].trim() !== savedBirth[p]);
  const guard = useLeaveGuard(text.trim() !== '' || birthChanged);

  const load = useCallback(
    () => Promise.all([getProfile(db), listBodyWeights(db)]).then(([profile, weights]) => ({ profile, weights })),
    [db],
  );
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      load()
        .then((d) => alive && setData(d))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [load, fail]),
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
    if (!(await askHealth(db))) return setNotice({ text: t.privacy.health.skipped, bad: true });
    setText('');
    await act(() => logBodyWeight(db, localDate(new Date()), kg), k.saved(w(kg)));
  };

  const birthRead = birthEmpty ? { date: null } : parseBirthDate(birthShown, today);
  const birthProblem = 'problem' in birthRead ? (birthRead.problem === 'minor' ? k.dateMinor : k.dateInvalid) : null;
  const saveBirth = async () => {
    if ('problem' in birthRead) return setBirthNotice({ text: birthProblem ?? k.dateInvalid, bad: true });
    await act(() => setBirthDate(db, birthRead.date));
    setBirthNotice({ text: birthRead.date ? k.dateSaved : k.dateRemoved });
    setBirth(null);
  };

  return (
    <View style={{ gap: space.sm }}>
      <LeaveDialog
        visible={guard.asking}
        problem={
          text.trim() !== '' && parseBodyWeight(text, profile.unit) === null
            ? k.invalid
            : birthChanged
              ? birthProblem
              : null
        }
        onSave={async () => {
          if (text.trim() !== '') await save();
          if (birthChanged) await saveBirth();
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

      <GoalCard profile={profile} act={act} />

      <CompareCard
        profile={profile}
        act={act}
        birth={birthShown}
        onBirth={(v) => {
          setBirth(v);
          setBirthNotice(null);
        }}
        onSubmit={saveBirth}
        notice={birthNotice}
        onSave={birthChanged ? saveBirth : undefined}
      />

      <View style={{ marginTop: space.sm, marginHorizontal: deleting ? 0 : -space.md }}>
        {deleting ? (
          <Confirm
            text={k.confirmDelete}
            loses={k.loses}
            keeps={k.keeps}
            note={k.deleteNote}
            yes={k.yesDelete}
            onYes={() =>
              act(() => deleteProfile(db), k.deleted).then(() => {
                setFigure(null);
                setDeleting(false);
              })
            }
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
