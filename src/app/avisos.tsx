// Todos los avisos de la app en un solo sitio, por deporte, aunque se esté viendo otro. Aquí mismo se responden.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { type NoticeGroup, type Pending, countByGroup } from '@/domain/notices';
import { OUTING_SPORTS, type OutingSportId } from '@/domain/sports';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupReminder } from '@/ui/backup-reminder';
import { CloudNotices } from '@/ui/cloud-notice';
import { GymNotices } from '@/ui/gym-notices';
import { Icon, type IconName } from '@/ui/icon';
import { MonthOffer } from '@/ui/month-parts';
import { YearOffer } from '@/ui/year-parts';
import { openNotices } from '@/ui/notice-count';
import { NoticeStack } from '@/ui/notices';
import { AdviceCard, LooseOuting } from '@/ui/plan-advice';
import { PlateauMany } from '@/ui/plateau';
import { ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { Shield } from '@/ui/shield';
import { useBody } from '@/ui/use-body';
import { useOutingWeek } from '@/ui/use-outing-week';
import { usePlateaus } from '@/ui/use-plateaus';
import { useToday } from '@/ui/use-today';
import { useWeek } from '@/ui/use-week';
import { WatchOffer } from '@/ui/watch-outing';
import { useFail } from '@/ui/use-fail';

/** Lo que se ha visto desde que se abrió: un grupo no se va al responderlo, para poder deshacer. */
type Shown = { groups: Set<NoticeGroup>; left: number; fresh: Partial<Record<NoticeGroup, number>> };

const merge = (now: Shown | null, pending: Pending[], fresh: Pending[]): Shown => ({
  groups: new Set([...(now?.groups ?? []), ...pending.map((p) => p.group)]),
  left: pending.length,
  fresh: now?.fresh ?? countByGroup(fresh),
});

export default function NoticesScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.notices;
  const db = useSQLiteContext();
  const today = useToday();
  const [shown, setShown] = useState<Shown | null>(null);
  /** Los grupos que tienen algo a la vista; con todo respondido, uno queda vacío y su título se quita. */
  const [filled, setFilled] = useState<Partial<Record<NoticeGroup, boolean>>>({});
  const fail = useFail();
  const read = useCallback(
    () =>
      openNotices(db)
        .then(({ pending, fresh }) => setShown((now) => merge(now, pending, fresh)))
        .catch(fail),
    [db, fail],
  );
  useFocusEffect(
    useCallback(() => {
      read();
    }, [read]),
  );
  const section = (group: NoticeGroup, icon: IconName, title: string, content: ReactNode) =>
    shown?.groups.has(group) ? (
      <View key={group} style={{ marginBottom: filled[group] ? space.xxl : 0 }}>
        <View
          style={{
            display: filled[group] ? 'flex' : 'none',
            marginBottom: space.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
          }}>
          <Icon name={icon} size={26} />
          <Txt accessibilityRole="header" variant="heading" style={{ flex: 1 }}>
            {title}
          </Txt>
          {shown.fresh[group] ? (
            <View style={{ paddingVertical: 3, paddingHorizontal: 10, borderRadius: 10, backgroundColor: c.accent }}>
              <Txt variant="small" style={{ fontSize: 13, fontWeight: '600', color: c.onAccent }}>
                {k.fresh(shown.fresh[group])}
              </Txt>
            </View>
          ) : null}
        </View>
        <View
          onLayout={(e) => {
            const some = e.nativeEvent.layout.height > 1;
            setFilled((now) => (Boolean(now[group]) === some ? now : { ...now, [group]: some }));
          }}>
          {content}
        </View>
      </View>
    ) : null;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingHorizontal: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle style={{ marginBottom: space.xl }}>{k.title}</ScreenTitle>
      {!shown ? <Txt muted>{t.today.screen.loading}</Txt> : null}
      {shown && !shown.left && !Object.values(filled).some(Boolean) ? (
        <View style={{ marginTop: 72, alignItems: 'center' }}>
          <Shield height={110}>
            <Icon name="check" size={55} color={c.onAccent} mono />
          </Shield>
          <Txt variant="heading" style={{ marginTop: space.xl, fontSize: 24, lineHeight: 29 }}>
            {k.none}
          </Txt>
          <Txt muted style={{ marginTop: space.sm, textAlign: 'center', maxWidth: 280 }}>
            {k.noneText}
          </Txt>
        </View>
      ) : null}
      {shown ? (
        <>
          {section('gym', 'gym', t.sports.names.gym, <GymSection today={today} onChanged={read} />)}
          {OUTING_SPORTS.map((s) =>
            section(s.id, s.icon, t.sports.names[s.id], <SportSection sport={s.id} today={today} onChanged={read} />),
          )}
          {section(
            'datos',
            'export',
            k.data,
            <NoticeStack flush>
              <CloudNotices />
              <BackupReminder />
            </NoticeStack>,
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

type Section = { today: string; onChanged: () => void };

function GymSection({ today, onChanged }: Section) {
  const { state, reload } = useWeek(today);
  const { body, reload: reloadBody } = useBody(today);
  const { plateaus, reload: reloadPlateaus } = usePlateaus(state, body, { today });
  const changed = () => {
    reload();
    onChanged();
  };
  return (
    <NoticeStack flush>
      {state ? (
        <GymNotices
          routine={state.routine}
          week={state.week}
          body={body}
          onChanged={changed}
          onBody={() => {
            reloadBody();
            onChanged();
          }}>
          <PlateauMany
            plateaus={plateaus}
            routine={state.routine}
            today={today}
            onChanged={() => {
              changed();
              reloadPlateaus();
            }}
          />
        </GymNotices>
      ) : null}
      <YearOffer today={today} />
      <MonthOffer today={today} />
    </NoticeStack>
  );
}

function SportSection({ sport, today, onChanged }: Section & { sport: OutingSportId }) {
  const { shown, reload } = useOutingWeek(sport, today);
  if (!shown) return null;
  const changed = () => {
    reload();
    onChanged();
  };
  return (
    <View style={{ gap: space.sm }}>
      <WatchOffer sport={sport} today={today} onChanged={changed} />
      {shown.hasPlan ? (
        <>
          <AdviceCard key={shown.advice?.kind} week={shown} today={today} onChanged={changed} />
          <LooseOuting week={shown} today={today} onChanged={changed} />
        </>
      ) : null}
    </View>
  );
}
