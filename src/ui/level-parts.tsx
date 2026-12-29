// El nivel en otras pantallas: la tarjeta grande de «Todo» y la que avisa que se subió.
import { router, useFocusEffect } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { countSports } from '@/db/all-sports';
import { isLevelShown, loadGains } from '@/db/level';
import { getSetting, setSetting } from '@/db/settings';
import { MIN_SPORTS } from '@/domain/all-sports';
import { type Gain, levelOf, levelUpOn, pointsOf } from '@/domain/level';
import { frameOf, rewardsBetween } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { Icon } from '@/ui/icon';
import { LevelBadge } from '@/ui/level-badge';
import { Card, Txt } from '@/ui/primitives';
import { rewardName, titleOf } from '@/ui/level-names';
import { RewardSample } from '@/ui/reward-parts';
import { Bar } from '@/ui/week-goal';

/** `null` mientras carga, y siempre si se ocultó. */
export function useGains(today: string, evenHidden = false): Gain[] | null {
  const db = useSQLiteContext();
  const [gains, setGains] = useState<Gain[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const next = evenHidden || (await isLevelShown(db)) ? await loadGains(db, today) : null;
        if (alive) setGains(next);
      })();
      return () => {
        alive = false;
      };
    }, [db, today, evenHidden]),
  );
  return gains;
}

const open = () => router.push('/nivel');

export function LevelCard({ today, style }: { today: string; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const t = useT();
  const k = t.level;
  const sex = useFigureSex();
  const gains = useGains(today);
  if (!gains) return null;
  const { level, into, cost } = levelOf(pointsOf(gains));
  const title = titleOf(level, t, sex) ?? k.name(level);
  return (
    <Pressable accessibilityRole="button" onPress={open} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Card style={[{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: 20 }, style]}>
        <LevelBadge level={level} size={84} />
        <View style={{ flex: 1, gap: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Txt variant="heading" style={{ flex: 1 }}>
              {title}
            </Txt>
            <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
          </View>
          <Bar part={into / cost} />
          <Txt variant="small" style={{ color: c.textSoft }}>
            {k.left(cost - into, level + 1)}
          </Txt>
        </View>
      </Card>
    </Pressable>
  );
}

/** Con un solo deporte no existe «Todo»: la tarjeta sale en el Progreso de ese deporte. */
export function LonelyLevelCard({ today, style }: { today: string; style?: StyleProp<ViewStyle> }) {
  const db = useSQLiteContext();
  const [alone, setAlone] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      countSports(db).then((n) => alive && setAlone(n > 0 && n < MIN_SPORTS));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return alone ? <LevelCard today={today} style={style} /> : null;
}

const TITLE_SEEN = 'level_title_seen';

async function celebrate(db: SQLiteDatabase, title: number) {
  if (Number((await getSetting(db, TITLE_SEEN)) ?? 0) >= title) return;
  await setSetting(db, TITLE_SEEN, String(title));
  router.push('/titulo');
}

/** «Subiste al nivel 8», con lo que se ganó. No sale si ese día no se subió. */
export function LevelUpCard({ date, today, style }: { date: string; today: string; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const t = useT();
  const k = t.level;
  const sex = useFigureSex();
  const db = useSQLiteContext();
  const gains = useGains(today);
  const up = gains && levelUpOn(gains, date);
  // Un título nuevo se celebra en pantalla completa, una sola vez.
  const title = up && date === today && frameOf(up.to) > frameOf(up.from) ? frameOf(up.to) : 0;
  useEffect(() => {
    if (title) celebrate(db, title);
  }, [db, title]);
  if (!up) return null;
  const won = rewardsBetween(up.from, up.to);
  return (
    <Pressable accessibilityRole="button" onPress={open} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Card style={[{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.xl }, style]}>
        <View style={{ width: 76, alignItems: 'center' }}>
          <LevelBadge level={up.to} size={92} />
        </View>
        <View style={{ flex: 1, gap: space.sm }}>
          <Txt variant="heading">{k.up(up.to)}</Txt>
          {won.map((r) => (
            <View key={r.level} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {r.kind === 'insignia' ? null : <RewardSample reward={r} width={46} height={36} />}
              <Txt variant="small" style={{ flex: 1, color: c.textSoft }}>
                {rewardName(r, t, sex, true)}
              </Txt>
            </View>
          ))}
        </View>
        <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
      </Card>
    </Pressable>
  );
}
