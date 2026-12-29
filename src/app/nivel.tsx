// El nivel: cuánto falta para el siguiente, de dónde salen los puntos y lo que se gana al subir.
import { ScrollView, View } from 'react-native';

import { LEVEL_SHOWN } from '@/db/level';
import { type GainKind, MAX_DAYS, POINTS, levelOf, pointsOf, weekPoints } from '@/domain/level';
import { REWARDS, type Reward } from '@/domain/level-rewards';
import { weekStartOf } from '@/domain/week';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { SceneSample } from '@/ui/image-scene';
import { useFigureSex } from '@/ui/current-figure';
import { LevelBadge } from '@/ui/level-badge';
import { rewardName, titleOf, useGains } from '@/ui/level-parts';
import { Card, CheckMark, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useFlag } from '@/ui/settings-sections';
import { useStreak } from '@/ui/streak-parts';
import { FigureDot, TintDot } from '@/ui/tint-choice';
import { useToday } from '@/ui/use-today';
import { Bar } from '@/ui/week-goal';

const SAMPLE = 40;
const KINDS = Object.keys(POINTS) as GainKind[];

export default function LevelScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.level;
  const today = useToday();
  const sex = useFigureSex();
  const gains = useGains(today, true);
  const { streak } = useStreak(today);
  const [shown, toggleShown] = useFlag(LEVEL_SHOWN);
  if (!gains) return <View style={{ flex: 1, backgroundColor: c.background }} />;

  const total = pointsOf(gains);
  const { level, into, cost } = levelOf(total);
  const title = titleOf(level, t, sex);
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
        {title ? <Txt variant="heading">{title}</Txt> : null}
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
  const sex = useFigureSex();
  return (
    <View
      accessible
      style={{ minHeight: 66, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      {r.kind === 'insignia' ? (
        <LevelBadge level={r.level} size={SAMPLE} />
      ) : r.kind === 'cuerpo' ? (
        <TintDot tint={r.tint} size={SAMPLE} />
      ) : r.kind === 'figura' ? (
        <FigureDot tone={r.tone} size={SAMPLE} />
      ) : (
        <View style={{ width: SAMPLE, height: SAMPLE, borderRadius: 10, overflow: 'hidden' }}>
          <SceneSample texture={r.texture} tone={r.tone} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '600' }}>{rewardName(r, t, sex)}</Txt>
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
