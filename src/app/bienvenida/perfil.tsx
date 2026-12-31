import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { getProfile, logBodyWeight, setBirthDate, setBodyUnit } from '@/db/profile';
import { loadText, localDate } from '@/domain/logging';
import { type DateText, type Profile, dateText, parseBirthDate, parseBodyWeight } from '@/domain/profile';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BigNumberField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { UnitSegments } from '@/ui/segments';
import { askHealth } from '@/ui/privacy-gate';
import { CompareCard, GoalCard } from '@/ui/profile-cards';
import { WelcomePage } from '@/ui/welcome-page';
import { useFail } from '@/ui/use-fail';

export default function WelcomeProfile() {
  const c = useTheme();
  const t = useT();
  const k = t.welcome.you;
  const db = useSQLiteContext();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [weight, setWeight] = useState<string | null>(null);
  const [birth, setBirth] = useState<DateText | null>(null);
  const [problem, setProblem] = useState<{ weight?: string; birth?: string }>({});

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getProfile(db)
        .then((p) => alive && setProfile(p))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, fail]),
  );
  const act = async (save: () => Promise<void>) => {
    await save();
    setProfile(await getProfile(db));
  };
  const next = () => router.push('/bienvenida/lista');
  if (!profile) return <View style={{ flex: 1, backgroundColor: c.background }} />;

  const { unit } = profile;
  const birthShown = birth ?? dateText(profile.birthDate);
  const done = async () => {
    const today = localDate(new Date());
    const kg = weight?.trim() ? parseBodyWeight(weight, unit) : null;
    const empty = !Object.values(birthShown).some((v) => v.trim());
    const date = empty ? { date: null } : parseBirthDate(birthShown, today);
    const wrong = {
      weight: weight?.trim() && kg === null ? t.profile.invalid : undefined,
      birth: 'problem' in date ? (date.problem === 'minor' ? t.profile.dateMinor : t.profile.dateInvalid) : undefined,
    };
    setProblem(wrong);
    if (wrong.weight || wrong.birth) return;
    if (kg !== null && (await askHealth(db))) await logBodyWeight(db, today, kg);
    if (birth && 'date' in date) await setBirthDate(db, date.date);
    next();
  };
  return (
    <WelcomePage
      step={3}
      title={k.title}
      text={k.text}
      onSkip={next}
      footer={
        <>
          {problem.weight || problem.birth ? (
            <Txt
              variant="small"
              accessibilityLiveRegion="polite"
              style={{ marginHorizontal: space.md, color: c.warning }}>
              {[problem.weight, problem.birth].filter(Boolean).join(' ')}
            </Txt>
          ) : null}
          <Button title={k.done} onPress={done} />
        </>
      }>
      <View style={{ marginTop: 22, gap: space.sm }}>
        <Card style={{ padding: space.lg, gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name="bodyWeight" size={28} />
            <Txt variant="subheading" style={{ flex: 1 }}>
              {t.profile.weight}
            </Txt>
            <UnitSegments value={unit} onChange={(u) => act(() => setBodyUnit(db, u))} />
          </View>
          <View>
            <Txt variant="small" muted>
              {k.weight(unit)}
            </Txt>
            <BigNumberField
              accessibilityLabel={k.weight(unit)}
              value={weight ?? (profile.weight ? loadText(profile.weight.kg, unit, t) : '')}
              onChangeText={(text) => {
                setWeight(text);
                setProblem((p) => ({ ...p, weight: undefined }));
              }}
              keyboardType="decimal-pad"
              placeholder="0"
            />
          </View>
        </Card>
        <GoalCard profile={profile} act={act} />
        <CompareCard
          profile={profile}
          act={act}
          birth={birthShown}
          onBirth={(v) => {
            setBirth(v);
            setProblem((p) => ({ ...p, birth: undefined }));
          }}
          onSubmit={() => {}}
          notice={null}
        />
      </View>
      <Txt variant="small" muted style={{ marginTop: space.lg, lineHeight: 20 }}>
        {k.privacy}
      </Txt>
    </WelcomePage>
  );
}
