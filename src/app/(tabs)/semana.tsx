import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import type { Week } from '@/db/week';
import type { Routine } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RotationStatus, useRotation } from '@/ui/rotation-status';
import { CycleWeek } from '@/ui/cycle-week';
import { NoticeStack } from '@/ui/notices';
import { DeloadBanner, StartDeload } from '@/ui/deload-ui';
import { DragScroll } from '@/ui/drag-scroll';
import { WeekList } from '@/ui/week-list';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { useWeek } from '@/ui/use-week';

// Pantalla "Semana": qué día de rutina cae en cada fecha de la semana en curso y cómo va cada uno.
export default function WeekScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { state, reload } = useWeek(useToday());
  const turn = useRotation();
  const t = useT();

  return (
    <DragScroll
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        {
          paddingTop: insets.top + space.md,
          paddingHorizontal: space.xl,
          paddingBottom: space.xxl + REST_BAR_SPACE,
        },
      ]}>
      <TopBar />
      <ScreenTitle style={{ marginTop: space.lg }}>{t.week.screen.title}</ScreenTitle>
      {state === undefined ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : state === null ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.noRoutine}
        </Txt>
      ) : (
        <>
          <Shown routine={state.routine} week={state.week} onChanged={reload}>
            <NoticeStack>
              <DeloadBanner week={state.week} onChanged={reload} />
            </NoticeStack>
            {turn.rotation ? (
              <View style={{ marginTop: space.md }}>
                <RotationStatus
                  rotation={turn.rotation}
                  names={turn.names}
                  today={state.week.today}
                  showNow={false}
                  onChanged={() => {
                    turn.reload();
                    reload();
                  }}
                />
              </View>
            ) : null}
          </Shown>
          <StartDeload routine={state.routine} week={state.week} onChanged={reload} />
        </>
      )}
    </DragScroll>
  );
}

// La semana con días fijos (semanal) o en orden (ciclo).
function Shown({ onChanged, ...props }: { routine: Routine; week: Week; onChanged: () => void; children?: ReactNode }) {
  return props.routine.mode === 'ciclo' ? <CycleWeek {...props} /> : <WeekList {...props} onChanged={onChanged} />;
}
