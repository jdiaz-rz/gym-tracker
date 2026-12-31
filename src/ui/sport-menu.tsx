// Menú de arriba a la izquierda para cambiar de deporte: el icono del deporte abre un panel con todos.
// La app recuerda el último.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { countSports, loadActivities } from '@/db/all-sports';
import { listOutings, saveSport } from '@/db/outings';
import { getActiveRoutine } from '@/db/routine';
import { MIN_SPORTS, allTotals } from '@/domain/all-sports';
import { localDate } from '@/domain/logging';
import { distanceText, durationText, totalsOf } from '@/domain/outings';
import { OUTING_SPORTS, type SportId } from '@/domain/sports';
import { addDays, weekStartOf } from '@/domain/week';
import { useT } from '@/i18n';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { AppModal } from '@/ui/app-modal';
import { setSport } from '@/ui/current-sport';
import { Icon } from '@/ui/icon';
import { openSport } from '@/ui/open-sport';
import { IconButton, Txt } from '@/ui/primitives';

const SPORTS = [{ id: 'gym', icon: 'gym' }, ...OUTING_SPORTS] as const;
/** Todos juntos: no es un deporte, y la app no lo recuerda como el último. */
const ALL = { id: 'todo', icon: 'allSports' } as const;

export type MenuId = SportId | 'todo';

export function SportMenu({ current }: { current: MenuId }) {
  const c = useTheme();
  const t = useT();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  /** Lo que dice debajo de cada uno: la rutina de Gimnasio y lo de esta semana en los demás. */
  const [details, setDetails] = useState<Partial<Record<MenuId, string>>>({});
  /** «Todo» sale cuando hay algo en más de un deporte. */
  const [several, setSeveral] = useState(current === 'todo');
  const options = several ? [...SPORTS, ALL] : SPORTS;
  const nameOf = (id: MenuId) => (id === 'todo' ? t.allSports.name : t.sports.names[id]);

  const show = () => {
    setOpen(true);
    const monday = weekStartOf(localDate(new Date()));
    countSports(db).then((n) => setSeveral(current === 'todo' || n >= MIN_SPORTS));
    Promise.all([
      getActiveRoutine(db).then((r) => ({ gym: r?.name })),
      loadActivities(db, { from: monday, to: addDays(monday, 6) }).then((all) => ({
        todo: t.allSports.menuDetail(allTotals(all).days),
      })),
      ...OUTING_SPORTS.map(async (s) => {
        const total = totalsOf(await listOutings(db, s.id, monday, addDays(monday, 6)));
        return {
          [s.id]: t.sports.menu.thisWeek(
            s.distance ? distanceText(total.distanceM, t) : durationText(total.durationSec),
          ),
        };
      }),
    ]).then((all) => setDetails(Object.assign({}, ...all)));
  };
  const choose = (id: MenuId) => {
    setOpen(false);
    if (id === current) return;
    if (id === 'todo') return router.replace('/todo');
    if (id === 'gym' || current === 'gym' || current === 'todo') return openSport(db, id);
    setSport(id);
    saveSport(db, id);
    // Entre deportes por salidas las pantallas son las mismas: se queda en la pestaña en que estaba.
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.sports.menu.change(nameOf(current))}
        onPress={show}
        hitSlop={4}
        style={({ pressed }) => ({
          height: 44,
          paddingHorizontal: space.sm,
          borderRadius: radius.md,
          backgroundColor: c.field,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Icon name={[...SPORTS, ALL].find((o) => o.id === current)?.icon ?? 'gym'} size={28} />
        <Icon name="down" size={16} color={c.textMuted} />
      </Pressable>
      <AppModal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.sports.menu.close}
            onPress={() => setOpen(false)}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: c.veil }}
          />
          <View
            style={[contentWidth, { marginTop: insets.top + space.md, paddingHorizontal: space.md }]}
            pointerEvents="box-none">
            <View
              accessibilityViewIsModal
              style={{
                padding: space.sm,
                paddingBottom: 18,
                gap: space.sm,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: c.tone('#333333'),
                backgroundColor: c.floating,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.md }}>
                <Txt accessibilityRole="header" variant="heading" style={{ flex: 1 }}>
                  {t.sports.menu.title}
                </Txt>
                <IconButton icon="close" label={t.sports.menu.close} onPress={() => setOpen(false)} />
              </View>
              {options.map((o) => {
                const on = o.id === current;
                const detail = details[o.id];
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => choose(o.id)}
                    style={({ pressed }) => ({
                      minHeight: on ? 92 : 84,
                      paddingHorizontal: space.lg,
                      paddingVertical: space.md,
                      borderRadius: 18,
                      backgroundColor: on ? c.accent : c.light ? c.panel : c.tone('#262626'),
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.lg,
                      opacity: pressed ? 0.7 : 1,
                    })}>
                    <Icon name={o.icon} size={touch - 4} mono={on} color={on ? c.onAccent : c.text} />
                    <View style={{ flex: 1 }}>
                      <Txt variant="heading" style={{ fontSize: 21, color: on ? c.onAccent : c.text }}>
                        {nameOf(o.id)}
                      </Txt>
                      {detail ? (
                        <Txt variant="small" numberOfLines={2} style={{ color: on ? c.onAccentMuted : c.textMuted }}>
                          {detail}
                        </Txt>
                      ) : null}
                    </View>
                    {on ? (
                      <Icon name="check" color={c.onAccent} mono />
                    ) : (
                      <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
                    )}
                  </Pressable>
                );
              })}
              <Txt variant="small" muted style={{ marginTop: space.sm, marginHorizontal: space.md }}>
                {t.sports.menu.note}
              </Txt>
            </View>
          </View>
        </View>
      </AppModal>
    </>
  );
}
