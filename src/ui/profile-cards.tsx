// Objetivo, nivel y con quién comparar la fuerza: en Ajustes > Perfil y en la bienvenida. Se guardan al tocarlos.
import { useSQLiteContext } from 'expo-sqlite';
import { Linking, Pressable, View } from 'react-native';

import { setGoal, setLevel, setSex } from '@/db/profile';
import { type DateText, GOALS, LEVELS, type Profile, SEXES } from '@/domain/profile';
import { useT } from '@/i18n';
import { space, touch, useTheme } from '@/theme';
import { BirthDateFields } from '@/ui/birth-date';
import { CompareChoice } from '@/ui/compare-choice';
import { setFigure } from '@/ui/current-figure';
import { Icon, type IconName } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { Choice } from '@/ui/setting-rows';

const GOAL_ICONS: Record<(typeof GOALS)[number], IconName> = { fuerza: 'plates', musculo: 'muscle', forma: 'fit' };
/** Crédito que pide la licencia de los datos de los rangos. */
const RANK_SOURCE = 'https://fitnessvolt.com/strength-standards/';

type Props = {
  profile: Profile;
  /** Guarda un cambio y vuelve a leer el perfil. */
  act: (save: () => Promise<void>) => void;
};

export function GoalCard({ profile, act }: Props) {
  const db = useSQLiteContext();
  const k = useT().profile;
  return (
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
                  <Txt variant="small" maxFontSizeMultiplier={1.15} style={{ fontWeight: '600', color: ink.text }}>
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
  );
}

export function CompareCard({
  profile,
  act,
  birth,
  onBirth,
  onSubmit,
  notice,
  onSave,
}: Props & {
  birth: DateText;
  onBirth: (birth: DateText) => void;
  onSubmit: () => void;
  notice: { text: string; bad?: boolean } | null;
  /** Con un botón propio para guardar la fecha. */
  onSave?: () => void;
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.profile;
  return (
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
            onPress={() => {
              const next = profile.sex === s ? null : s;
              setFigure(next);
              act(() => setSex(db, next));
            }}
          />
        ))}
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.lg, gap: space.md }}>
        <Txt variant="subheading">{k.birthDate}</Txt>
        <BirthDateFields value={birth} onChange={onBirth} onSubmit={onSubmit} />
      </View>
      {onSave ? <Button title={k.saveDate} onPress={onSave} /> : null}
      {notice ? (
        <Txt variant="small" accessibilityLiveRegion="polite" style={{ color: notice.bad ? c.warning : c.textMuted }}>
          {notice.text}
        </Txt>
      ) : null}
      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(RANK_SOURCE)} style={{ minHeight: touch }}>
        <Txt muted style={{ fontSize: 13, lineHeight: 18, textDecorationLine: 'underline' }}>
          {t.ranks.source}
        </Txt>
      </Pressable>
    </Card>
  );
}
