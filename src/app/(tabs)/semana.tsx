import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WEEKDAY_LABEL, WEEKDAYS, weekdayOf } from '@/domain/routine';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { daySummary, useActiveRoutine } from '@/ui/day-plan';
import { AccentBar, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';

// Pantalla "Semana": qué día de rutina cae en cada día de la semana.
export default function WeekScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const routine = useActiveRoutine();
  const today = weekdayOf(new Date());

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        {
          paddingTop: insets.top + space.lg,
          paddingHorizontal: space.lg,
          paddingBottom: space.xxl + REST_BAR_SPACE,
        },
      ]}>
      <TopBar />
      <Txt variant="title" style={{ marginTop: space.xs }}>
        Semana
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>
      {routine === undefined ? (
        <Txt muted style={{ marginTop: space.xl }}>
          Cargando…
        </Txt>
      ) : routine === null ? (
        <Txt muted style={{ marginTop: space.xl }}>
          No hay una rutina activa.
        </Txt>
      ) : (
        <>
          <Txt muted style={{ marginTop: space.md, marginBottom: space.lg }}>
            {routine.name}
          </Txt>
          <Card>
            {WEEKDAYS.map((wd, i) => {
              const day = routine.days.find((d) => d.weekday === wd);
              const isToday = wd === today;
              return (
                <Pressable
                  key={wd}
                  accessibilityRole="button"
                  disabled={!day}
                  onPress={() =>
                    day &&
                    router.push({
                      pathname: '/dia/[id]',
                      params: { id: day.id },
                    })
                  }
                  style={({ pressed }) => ({
                    minHeight: touch + 12,
                    paddingHorizontal: space.lg,
                    paddingVertical: space.md,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.md,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: c.border,
                    borderLeftWidth: 3,
                    borderLeftColor: isToday ? c.accent : 'transparent',
                    opacity: pressed ? 0.6 : 1,
                  })}>
                  <View style={{ width: 92 }}>
                    <Txt
                      variant="small"
                      style={{
                        fontWeight: '700',
                        color: isToday ? c.text : c.textMuted,
                      }}>
                      {WEEKDAY_LABEL[wd]}
                    </Txt>
                    {isToday ? (
                      <Txt variant="small" style={{ color: c.textFaint }}>
                        Hoy
                      </Txt>
                    ) : null}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt
                      style={{
                        fontWeight: '700',
                        color: day ? c.text : c.textFaint,
                      }}>
                      {day ? day.name : 'Descanso'}
                    </Txt>
                    {day ? (
                      <Txt variant="small" muted>
                        {daySummary(day)}
                      </Txt>
                    ) : null}
                  </View>
                  {day ? <Ionicons name="chevron-forward" size={18} color={c.textFaint} /> : null}
                </Pressable>
              );
            })}
          </Card>
        </>
      )}
    </ScrollView>
  );
}
