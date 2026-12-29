// El nivel: cuánto falta para el siguiente, lo próximo que se gana, de dónde salen los puntos y todo lo que hay por ganar.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ScrollView, View } from 'react-native';

import { getGymLook, saveGymLook } from '@/db/gym-image';
import { LEVEL_SHOWN } from '@/db/level';
import { withBack } from '@/domain/gym-image';
import { type Gain, type GainKind, MAX_DAYS, POINTS, levelOf, pointsOf, weekPoints } from '@/domain/level';
import { FRAME_EVERY, REWARDS, type Reward, frameOf, nextReward } from '@/domain/level-rewards';
import { weekStartOf } from '@/domain/week';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { contentWidth, space, useTheme } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { Icon, type IconName } from '@/ui/icon';
import { LevelBadge } from '@/ui/level-badge';
import { rewardName, titleOf } from '@/ui/level-names';
import { useGains } from '@/ui/level-parts';
import { Card, ScreenTitle, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RewardGroup, RewardSample } from '@/ui/reward-parts';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useFlag } from '@/ui/settings-sections';
import { useStreak } from '@/ui/streak-parts';
import { useToday } from '@/ui/use-today';
import { Bar } from '@/ui/week-goal';

const KINDS = Object.keys(POINTS) as GainKind[];
const ICONS: Record<GainKind, IconName> = { gym: 'gym', salida: 'route', semana: 'week', logro: 'cup' };

/** Lo que se gana, por título: el primer grupo es antes de tener uno. */
const GROUPS = Array.from({ length: frameOf(Infinity) + 1 }, (_, frame) => ({
  at: Math.max(1, frame * FRAME_EVERY),
  rewards: REWARDS.filter((r) => r.kind !== 'insignia' && frameOf(r.level) === frame),
}));

export default function LevelScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.level;
  const db = useSQLiteContext();
  const today = useToday();
  const sex = useFigureSex();
  const gains = useGains(today, true);
  const { streak } = useStreak(today);
  const [shown, toggleShown] = useFlag(LEVEL_SHOWN);
  if (!gains) return <View style={{ flex: 1, backgroundColor: c.background }} />;

  const { level, into, cost } = levelOf(pointsOf(gains));
  const title = titleOf(level, t, sex);
  const ahead = GROUPS.find((g) => g.at > level && g.at >= FRAME_EVERY);
  const next = nextReward(level);
  const trained = gains.findLast((g) => g.kind === 'gym')?.date;
  /** Lo deja puesto en la imagen y abre la del último entreno. */
  const use = async (r: Reward, date: string) => {
    const look = await getGymLook(db);
    const change =
      r.kind === 'fondo'
        ? withBack(look, { back: r.texture, tone: r.tone })
        : {
            ...look,
            body: true,
            ...(r.kind === 'cuerpo' ? { tint: r.tint } : r.kind === 'figura' && { figure: r.tone }),
          };
    await saveGymLook(db, change);
    router.push({ pathname: '/imagen-gym/[cual]', params: { cual: date } });
  };
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingHorizontal: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.title}</ScreenTitle>
      <Card style={{ marginTop: space.lg, padding: 18, paddingTop: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl }}>
          <LevelBadge level={level} size={164} maxWidth={146} />
          <View style={{ flex: 1, gap: space.xs }}>
            {title ? <Txt muted>{k.name(level)}</Txt> : null}
            <Txt variant="heading" adjustsFontSizeToFit numberOfLines={1} style={{ fontSize: 28, lineHeight: 34 }}>
              {title ?? k.name(level)}
            </Txt>
            {ahead ? (
              <Txt style={{ marginTop: space.xs, color: c.textSoft }}>
                {k.edge(titleOf(ahead.at, t, sex)!, ahead.at)}
              </Txt>
            ) : null}
          </View>
        </View>
        <View style={{ marginTop: space.xl, gap: space.sm }}>
          <Bar part={into / cost} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
            <Txt style={{ fontWeight: '600' }}>{k.points(cost - into)}</Txt>
            <Txt variant="small" muted>
              {k.to(level + 1)}
            </Txt>
          </View>
        </View>
      </Card>
      {next ? (
        <Card style={{ marginTop: space.sm, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <RewardSample reward={next} width={76} height={58} />
          <View style={{ flex: 1, gap: 1 }}>
            <Txt variant="small" muted>
              {k.nextWin}
            </Txt>
            <Txt variant="subheading">{rewardName(next, t, sex)}</Txt>
            <Txt variant="small" muted>
              {next.kind === 'insignia' ? k.forBadge : k.forImages}
            </Txt>
          </View>
        </Card>
      ) : null}

      <SectionLabel
        actions={
          <Txt variant="small" muted>
            {k.week}
          </Txt>
        }>
        {k.how}
      </SectionLabel>
      <RowsCard>
        {KINDS.map((kind) => (
          <PointsRow key={kind} kind={kind} {...weekOf(kind, gains, today, streak?.goal ?? 0, t)} />
        ))}
      </RowsCard>
      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {k.rules(MAX_DAYS)}
      </Txt>

      <SectionLabel>{k.rewardsTitle}</SectionLabel>
      <View style={{ gap: space.sm }}>
        {GROUPS.map(({ at, rewards }) => (
          <RewardGroup
            key={at}
            at={at}
            title={titleOf(at, t, sex) ?? k.start}
            range={at < FRAME_EVERY ? k.range(at, FRAME_EVERY - 1) : k.since(at)}
            rewards={rewards}
            level={level}
            onUse={trained ? (r) => use(r, trained) : undefined}
          />
        ))}
      </View>

      <RowsCard style={{ marginTop: space.xl }}>
        <SettingRow
          icon={shown ? 'eye' : 'hide'}
          title={k.show}
          detail={shown ? k.showOn : k.showOff}
          on={shown}
          onPress={toggleShown}
        />
      </RowsCard>
    </ScrollView>
  );
}

/** Lo que dio esta semana y de dónde salió, o lo que falta. */
function weekOf(kind: GainKind, gains: Gain[], today: string, goal: number, t: Dict): { points: number; note: string } {
  const k = t.level;
  const monday = weekStartOf(today);
  const points = weekPoints(gains, monday)[kind];
  const n = points / POINTS[kind];
  if (kind === 'semana') {
    const active = new Set(
      gains.filter((g) => g.date >= monday && (g.kind === 'gym' || g.kind === 'salida')).map((g) => g.date),
    );
    return { points, note: n ? k.met : goal ? k.missing(Math.max(1, goal - active.size)) : k.none };
  }
  return { points, note: !n ? k.none : kind === 'logro' ? k.achieved(n) : k.days(n) };
}

function PointsRow({ kind, points, note }: { kind: GainKind; points: number; note: string }) {
  const c = useTheme();
  const k = useT().level;
  return (
    <View
      accessible
      style={{ minHeight: 72, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Icon name={ICONS[kind]} size={28} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="subheading">{k.gains[kind]}</Txt>
        <Txt variant="small" muted>
          {k.each(POINTS[kind], kind === 'semana')}
        </Txt>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Txt
          variant="number"
          style={{ fontSize: 20, lineHeight: 26, letterSpacing: 0, color: points ? c.text : c.textFaint }}>
          {points ? k.plus(points) : '0'}
        </Txt>
        <Txt variant="small" muted>
          {note}
        </Txt>
      </View>
    </View>
  );
}
