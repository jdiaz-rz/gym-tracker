// El nivel: cuánto falta para el siguiente, de dónde salen los puntos y lo que se gana al subir.
import { useSQLiteContext } from 'expo-sqlite';
import { ScrollView, View } from 'react-native';

import { LEVEL_SHOWN, saveTint } from '@/db/level';
import { type GainKind, MAX_DAYS, POINTS, levelOf, pointsOf, weekPoints } from '@/domain/level';
import { BODY_TINTS, REWARDS, type Reward } from '@/domain/level-rewards';
import { weekStartOf } from '@/domain/week';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyOfExercise } from '@/ui/body-mini';
import { setTint, useTint } from '@/ui/body-tint';
import { BACKS } from '@/ui/gym-image';
import { LevelBadge } from '@/ui/level-badge';
import { rewardName, useGains } from '@/ui/level-parts';
import { Card, CheckMark, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useFlag } from '@/ui/settings-sections';
import { useStreak } from '@/ui/streak-parts';
import { TintChoice } from '@/ui/tint-choice';
import { useToday } from '@/ui/use-today';
import { Bar } from '@/ui/week-goal';

const SAMPLE = 40;
const KINDS = Object.keys(POINTS) as GainKind[];

export default function LevelScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.level;
  const db = useSQLiteContext();
  const today = useToday();
  const gains = useGains(today, true);
  const { streak } = useStreak(today);
  const { tint } = useTint();
  const [shown, toggleShown] = useFlag(LEVEL_SHOWN);
  if (!gains) return <View style={{ flex: 1, backgroundColor: c.background }} />;

  const total = pointsOf(gains);
  const { level, into, cost } = levelOf(total);
  const week = weekPoints(gains, weekStartOf(today));
  const won = KINDS.filter((kind) => week[kind] > 0);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingHorizontal: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.title}</ScreenTitle>
      <Card style={{ marginTop: space.xl, padding: space.xl, gap: space.lg, alignItems: 'center' }}>
        <LevelBadge level={level} size={156} />
        <View style={{ alignSelf: 'stretch', gap: space.sm }}>
          <Bar part={into / cost} />
          <Txt style={{ fontWeight: '600', textAlign: 'center' }}>{k.left(cost - into, level + 1)}</Txt>
          <Txt variant="small" muted style={{ textAlign: 'center' }}>
            {k.total(total)}
          </Txt>
        </View>
      </Card>

      <SectionLabel>{k.week}</SectionLabel>
      {won.length ? (
        <RowsCard>
          {won.map((kind) => (
            <PointsRow key={kind} title={k.gains[kind]} points={k.plus(week[kind])} />
          ))}
        </RowsCard>
      ) : (
        <Txt muted>{k.weekNone}</Txt>
      )}

      <SectionLabel>{k.how}</SectionLabel>
      <RowsCard>
        {KINDS.map((kind) => (
          <PointsRow
            key={kind}
            title={k.gains[kind]}
            detail={kind === 'semana' && streak ? k.goalHint(streak.goal) : undefined}
            points={k.plus(POINTS[kind])}
          />
        ))}
        <Txt variant="small" muted style={{ paddingVertical: 14 }}>
          {k.rules(MAX_DAYS)}
        </Txt>
      </RowsCard>

      <SectionLabel>{k.tint}</SectionLabel>
      <Card style={{ padding: space.lg, gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <BodyOfExercise main="pecho" others={['deltoide_anterior', 'triceps']} />
        </View>
        <TintChoice
          level={level}
          value={tint}
          onChange={(next) => {
            setTint(next);
            saveTint(db, next);
          }}
        />
        <Txt variant="small" muted>
          {k.tintNote}
        </Txt>
      </Card>

      <SectionLabel>{k.rewardsTitle}</SectionLabel>
      <RowsCard>
        {REWARDS.map((r) => (
          <RewardRow key={r.level} reward={r} won={r.level <= level} />
        ))}
      </RowsCard>

      <RowsCard style={{ marginTop: space.xl }}>
        <SettingRow title={k.show} detail={shown ? k.showOn : k.showOff} on={shown} onPress={toggleShown} />
      </RowsCard>
    </ScrollView>
  );
}

/** Con su muestra a la izquierda: el color, el fondo o la forma de la insignia. */
function RewardRow({ reward: r, won }: { reward: Reward; won: boolean }) {
  const t = useT();
  const look = { width: SAMPLE, height: SAMPLE, borderRadius: r.kind === 'fondo' ? 10 : SAMPLE / 2 };
  return (
    <View
      accessible
      style={{ minHeight: 66, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      {r.kind === 'insignia' ? (
        <LevelBadge level={r.level} size={SAMPLE} />
      ) : (
        <View
          style={[
            look,
            { backgroundColor: r.kind === 'cuerpo' ? BODY_TINTS[r.tint] : (BACKS[r.back].fill ?? undefined) },
          ]}
        />
      )}
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '600' }}>{rewardName(r, t)}</Txt>
        <Txt variant="small" muted>
          {t.level.name(r.level)}
        </Txt>
      </View>
      {won ? <CheckMark on size={26} /> : null}
    </View>
  );
}

function PointsRow({ title, detail, points }: { title: string; detail?: string; points: string }) {
  return (
    <View
      accessible
      style={{ minHeight: 58, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ flex: 1 }}>
        <Txt>{title}</Txt>
        {detail ? (
          <Txt variant="small" muted>
            {detail}
          </Txt>
        ) : null}
      </View>
      <Txt variant="subheading">{points}</Txt>
    </View>
  );
}
