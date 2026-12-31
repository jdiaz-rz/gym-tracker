import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { createRoutine } from '@/db/routines';
import { BY_DAYS, type RoutinePick, ownRoutines, pickedRoutine } from '@/db/welcome';
import { type Routine, withoutDays } from '@/domain/routine';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { DayRow } from '@/ui/day-row';
import { MenuRow, Wide } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { useBusy } from '@/ui/use-busy';
import { WelcomePage } from '@/ui/welcome-page';
import { useWelcomePick } from '@/ui/welcome-pick';
import { useFail } from '@/ui/use-fail';

const DAYS = [3, 4, 5, 6] as const;

export default function WelcomeRoutine() {
  const c = useTheme();
  const t = useT();
  const k = t.welcome.routine;
  const db = useSQLiteContext();
  const { pick, setPick } = useWelcomePick();
  const [routine, setRoutine] = useState<Routine | null>(null);
  /** La última que se armó desde aquí. */
  const [mine, setMine] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useBusy();

  // Si se saltó y se vuelve, sigue propuesta la de 4 días.
  const shown: RoutinePick = pick ?? { example: BY_DAYS[4] };
  const shownId = 'mine' in shown ? shown.mine : shown.example;
  const isMine = 'mine' in shown;
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const newest = (await ownRoutines(db)).at(-1) ?? null;
        if (!alive) return;
        setMine(newest);
        // Se acaba de armar una: es la que se quiere usar.
        if (newest && newest.id !== mine?.id) return setPick({ mine: newest.id });
        const loaded = await pickedRoutine(db, isMine ? { mine: shownId } : { example: shownId });
        if (alive) setRoutine(loaded);
      })().catch(fail);
      return () => {
        alive = false;
      };
    }, [db, shownId, isMine, mine?.id, setPick, fail]),
  );

  const go = (chosen: RoutinePick) => {
    setPick(chosen);
    router.push('/bienvenida/perfil');
  };
  const scratch = async () => {
    setBusy(true);
    const id = await createRoutine(db, t.routines.list.defaultName, null);
    setBusy(false);
    router.push({ pathname: '/editar-rutina/[id]', params: { id } });
  };
  return (
    <WelcomePage
      step={2}
      title={k.title}
      text={k.text}
      onSkip={() => go(null)}
      footer={<Button title={k.use} disabled={busy || !routine} onPress={() => go(shown)} />}>
      <Wide style={{ marginTop: 22, flexDirection: 'row', gap: space.sm }}>
        {DAYS.map((n) => {
          const on = shownId === BY_DAYS[n];
          return (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={t.common.days(n)}
              onPress={() => setPick({ example: BY_DAYS[n] })}
              style={({ pressed }) => ({
                flex: 1,
                height: 76,
                borderRadius: 18,
                backgroundColor: on ? c.text : c.surface,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.75 : 1,
              })}>
              <Txt variant="title" style={{ fontSize: 32, lineHeight: 38, color: on ? c.background : c.text }}>
                {n}
              </Txt>
            </Pressable>
          );
        })}
      </Wide>
      {routine ? (
        <Card style={{ marginTop: space.lg, paddingHorizontal: space.lg, paddingTop: 18, paddingBottom: 6 }}>
          <Txt accessibilityRole="header" variant="heading" style={{ marginBottom: 6 }}>
            {withoutDays(routine.name)}
          </Txt>
          {routine.days.length ? (
            routine.days.map((d, i) => (
              <DayRow
                key={d.id}
                weekday={d.weekday}
                name={d.name}
                exercises={d.exercises.map((e) => ({ sets: e.sets, exerciseId: e.options[0].exerciseId }))}
                last={i === routine.days.length - 1}
              />
            ))
          ) : (
            <Txt muted style={{ marginBottom: space.md }}>
              {k.empty}
            </Txt>
          )}
        </Card>
      ) : null}
      <View style={{ marginTop: space.md }}>
        {mine && !isMine ? (
          <MenuRow first icon="routines" title={k.pickMine(mine.name)} onPress={() => setPick({ mine: mine.id })} />
        ) : null}
        <MenuRow first={!mine || isMine} icon="routines" title={k.more} onPress={() => router.push('/ejemplos')} />
        <MenuRow icon="add" title={k.scratch} disabled={busy} onPress={scratch} />
        <MenuRow icon="ai" title={k.ai} onPress={() => router.push('/rutina-ia')} />
      </View>
    </WelcomePage>
  );
}
