// El nivel en otras pantallas: la tarjeta grande de «Todo» y la que avisa que se subió.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { countSports } from '@/db/all-sports';
import { isLevelShown, loadGains } from '@/db/level';
import { MIN_SPORTS } from '@/domain/all-sports';
import { type Gain, levelOf, levelUpOn, pointsOf } from '@/domain/level';
import { type Reward, nextReward, rewardsBetween } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { LevelBadge } from '@/ui/level-badge';
import { Card, Txt } from '@/ui/primitives';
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

export function rewardName(r: Reward, t: Dict): string {
  const k = t.level.rewards;
  if (r.kind === 'cuerpo') return k.body(t.level.tints[r.tint]);
  if (r.kind === 'fondo') return k.back(t.gymImage.backs[r.texture], t.gymImage.tones[r.tone]);
  if (r.kind === 'figura') return k.figure(t.gymImage.tones[r.tone]);
  return k.badge;
}

const open = () => router.push('/nivel');

export function LevelCard({ today, style }: { today: string; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const k = t.level;
  const gains = useGains(today);
  if (!gains) return null;
  const { level, into, cost } = levelOf(pointsOf(gains));
  const next = nextReward(level);
  return (
    <Pressable accessibilityRole="button" onPress={open} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Card style={[{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.lg }, style]}>
        <LevelBadge level={level} size={92} />
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Txt variant="heading" style={{ flex: 1 }}>
              {k.name(level)}
            </Txt>
            <Icon name="forward" size={20} />
          </View>
          <Bar part={into / cost} />
          <Txt variant="small" style={{ fontWeight: '600' }}>
            {k.left(cost - into, level + 1)}
          </Txt>
          {next ? (
            <Txt variant="small" muted>
              {k.nextReward(next.level, rewardName(next, t))}
            </Txt>
          ) : null}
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

/** «Subiste al nivel 8», con lo que se ganó. No sale si ese día no se subió. */
export function LevelUpCard({ date, today, style }: { date: string; today: string; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const t = useT();
  const k = t.level;
  const gains = useGains(today);
  const up = gains && levelUpOn(gains, date);
  if (!up) return null;
  const won = rewardsBetween(up.from, up.to);
  return (
    <Pressable accessibilityRole="button" onPress={open} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <Card style={[{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: 14 }, style]}>
        <LevelBadge level={up.to} size={64} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="subheading">{k.up(up.to)}</Txt>
          {won.map((r) => (
            <Txt key={r.level} variant="small" style={{ color: c.textSoft }}>
              {k.won(rewardName(r, t))}
            </Txt>
          ))}
        </View>
        <Icon name="forward" size={20} />
      </Card>
    </Pressable>
  );
}
