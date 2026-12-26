// Cambios de hoy desde cualquier pantalla: guardar un cambio solo hoy y el aviso que ofrece pasarlo a la rutina
// ("También en mi rutina" / "Solo hoy"). Si no se toca, el aviso se va solo y el cambio queda solo hoy.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { getSetting } from '@/db/settings';
import { type CommitContext, type CommitWhat, commitToRoutine, loadItems, saveItems } from '@/db/today';
import { type Routine, isSavedDay } from '@/domain/routine';
import { type TodayItem, itemOf, removeItem, updateItem } from '@/domain/today';
import type { Week } from '@/db/week';
import { ZoneContext, contentWidth, radius, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt, IconButton, SmallButton } from '@/ui/primitives';
import { isOwn } from '@/ui/today-editor';

export type Notice = { text: string; what?: CommitWhat };

/** Ids de los ejercicios del día de hoy en la rutina (los que pueden pasar a la rutina). */
export function dayIdsOf(routine: Routine, week: Week): string[] {
  return routine.days.find((d) => d.id === week.todayDay?.id)?.exercises.map((e) => e.id) ?? [];
}

export function commitContext(routine: Routine, week: Week): CommitContext {
  const list = week.todayDay?.exercises ?? [];
  const items = week.todayItems;
  return {
    date: week.today,
    dayId: week.todayDay?.id ?? '',
    dayExerciseIds: dayIdsOf(routine, week),
    effective: (it) => {
      const ex = list[items.findIndex((x) => x.id === it.id)];
      return { sets: ex.sets, repsMin: ex.repsMin, repsMax: ex.repsMax };
    },
  };
}

/** Aviso de cambios de hoy, con su temporizador y el ajuste de si se pregunta. */
export function useTodayNotice(
  state: { routine: Routine; week: Week } | null | undefined,
  reload: () => void,
  /** Un cambio que ya venía guardado de otra pantalla. */
  arrived: Notice | null = null,
) {
  const db = useSQLiteContext();
  const t = useT();
  const [ask, setAsk] = useState(true);
  const [notice, setNotice] = useState<Notice | null>(arrived);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.what ? 10_000 : 4_000);
    return () => clearTimeout(timer);
  }, [notice]);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, 'today_changes_ask').then((v) => setAsk(v !== '0'));
    }, [db]),
  );

  // Un día guardado no es de la rutina: sus cambios de hoy no se ofrecen para la rutina.
  const offerRoutine = ask && !(state?.week.todayDay && isSavedDay(state.week.todayDay.id));

  /** Guarda la lista de hoy y avisa; `what` es lo que se ofrecería pasar a la rutina. */
  const save = async (next: TodayItem[], text: string, what?: CommitWhat) => {
    if (!state?.week.todayDay) return;
    await saveItems(db, state.week.today, state.week.todayDay.id, next);
    reload();
    setNotice(offerRoutine && what ? { text, what } : { text });
  };

  /** Cambia solo hoy un ejercicio de la lista (por su id en la lista) y ofrece pasarlo a la rutina. */
  const changeExercise = async (exId: string, patch: Partial<Omit<TodayItem, 'id'>>, text: string) => {
    if (!state) return;
    const items = await freshItems();
    const item = itemOf(items, exId);
    if (!item) return;
    const own = isOwn(item, dayIdsOf(state.routine, state.week));
    await save(updateItem(items, item.id, patch), text, own ? { kind: 'item', itemId: item.id } : undefined);
  };

  /** Quita solo hoy un ejercicio de la lista (por su id en la lista). */
  const removeExercise = async (exId: string, text: string) => {
    if (!state) return;
    const items = await freshItems();
    const item = itemOf(items, exId);
    if (item) await save(removeItem(items, item.id), text);
  };

  /** Lo guardado (no lo de la pantalla), para no pisar un cambio hecho justo antes, como el descanso. */
  const freshItems = async () => {
    const week = state!.week;
    return (week.todayDay && (await loadItems(db, week.today, week.todayDay.id))) ?? week.todayItems;
  };

  /** Un cambio ya guardado (como el descanso): relee la lista y ofrece pasarlo a la rutina. */
  const offer = (exId: string, text: string) => {
    if (!state) return;
    const item = itemOf(state.week.todayItems, exId);
    reload();
    const own = item !== undefined && isOwn(item, dayIdsOf(state.routine, state.week));
    setNotice(offerRoutine && own ? { text, what: { kind: 'item', itemId: item.id } } : { text });
  };

  const toRoutine = async (what: CommitWhat) => {
    if (!state) return;
    await commitToRoutine(db, commitContext(state.routine, state.week), await freshItems(), what);
    reload();
    setNotice({ text: what.kind === 'all' ? t.today.notice.routineLikeToday : t.today.notice.savedInRoutine });
  };

  const shown = notice?.what && !offerRoutine ? { text: notice.text } : notice;
  return { notice: shown, setNotice, save, changeExercise, removeExercise, offer, toRoutine };
}

/** El aviso flotante arriba de la pantalla. */
export function TodayNoticeBanner({
  notice,
  onRoutine,
  onClose,
}: {
  notice: Notice | null;
  onRoutine: (what: CommitWhat) => void;
  onClose: () => void;
}) {
  const c = useTheme();
  const t = useT();
  if (!notice) return null;
  const { what } = notice;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: space.sm, left: space.md, right: space.md }}>
      <View
        accessibilityLiveRegion="polite"
        style={[
          contentWidth,
          {
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: c.tone('#3D3D3D'),
            backgroundColor: c.light ? c.floating : c.control,
            shadowColor: '#000',
            shadowOpacity: c.light ? 0.2 : 0.6,
            shadowRadius: 16,
            elevation: 12,
          },
        ]}>
        {what ? (
          <View style={{ padding: space.lg }}>
            <Txt variant="subheading">{notice.text.replace(/\.$/, '')}</Txt>
            <Txt variant="small" muted style={{ marginTop: 3, marginBottom: 14 }}>
              {t.today.notice.ifNothing}
            </Txt>
            <ZoneContext value="panel">
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1.6 }}>
                  <SmallButton title={t.today.notice.alsoRoutine} onPress={() => onRoutine(what)} accent />
                </View>
                <View style={{ flex: 1 }}>
                  <SmallButton title={t.today.notice.onlyToday} onPress={onClose} />
                </View>
              </View>
            </ZoneContext>
          </View>
        ) : (
          <View style={{ minHeight: 60, paddingLeft: space.lg, paddingRight: 6, flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: space.sm }}>
              <Icon name="check" size={22} color={c.text} />
              <Txt style={{ flex: 1, fontWeight: '600' }}>{notice.text}</Txt>
            </View>
            <View style={{ justifyContent: 'center' }}>
              <IconButton icon="close" label={t.today.notice.close} onPress={onClose} />
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
