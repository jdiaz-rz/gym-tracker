import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { EXAMPLES } from '@/db/example-routines';
import { routineText } from '@/db/factory-names';
import type { SeedRoutine } from '@/db/routine-seed';
import { createRoutine, sourceOfSeed } from '@/db/routines';
import { WEEKDAYS, cleanDayName, withoutDays } from '@/domain/routine';
import { useLang, useT } from '@/i18n';
import { contentWidth, radius, space, useTheme } from '@/theme';
import { DayRow } from '@/ui/day-row';
import { FocusBox, FocusPanel } from '@/ui/focus';
import { Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { DayCell } from '@/ui/routine-when';
import { useBusy } from '@/ui/use-busy';

// Rutinas de ejemplo: ver los días de cada una y copiar la que guste a Mis rutinas.
export default function ExamplesScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.routines.examples;
  const lang = useLang();
  const db = useSQLiteContext();
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useBusy();
  const copy = async (e: SeedRoutine) => {
    setBusy(true);
    const id = await createRoutine(db, t.routines.list.copyOf(routineText(e.name, lang)), sourceOfSeed(e));
    router.replace({ pathname: '/editar-rutina/[id]', params: { id } });
  };
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.title}</ScreenTitle>
      <Txt muted style={{ marginTop: 10, marginBottom: 20 }}>
        {k.text}
      </Txt>
      <Wide style={{ gap: space.sm }}>
        {EXAMPLES.map((e) => {
          const on = open === e.id;
          const name = withoutDays(routineText(e.name, lang));
          const head = (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: on }}
              onPress={() => setOpen(on ? null : e.id)}
              style={({ pressed }) => ({
                padding: space.lg,
                paddingBottom: on ? 14 : space.md,
                flexDirection: 'row',
                alignItems: 'baseline',
                gap: space.md,
                opacity: pressed ? 0.7 : 1,
              })}>
              <Txt variant="heading" style={{ flex: 1, fontSize: 19, lineHeight: 24, color: on ? c.onAccent : c.text }}>
                {name}
              </Txt>
              <Txt style={{ color: on ? c.onAccentMuted : c.textMuted }}>{t.common.days(e.days.length)}</Txt>
            </Pressable>
          );
          if (!on) {
            return (
              <Card inset key={e.id} style={{ borderRadius: radius.lg }}>
                {head}
                <Pressable
                  accessible={false}
                  onPress={() => setOpen(e.id)}
                  style={{ paddingHorizontal: space.lg, paddingBottom: space.lg, flexDirection: 'row', gap: space.xs }}>
                  {WEEKDAYS.map((w, i) => {
                    const train = e.days.some((d) => d.weekday === w);
                    return (
                      <DayCell
                        key={w}
                        letter={t.common.weekdayInitials[i]}
                        on={train}
                        color={train ? c.tone('#5A1A1A') : c.tone('#1C1C1C')}
                        height={26}
                      />
                    );
                  })}
                </Pressable>
              </Card>
            );
          }
          return (
            <FocusBox key={e.id} on alone>
              {head}
              <FocusPanel alone gap={0}>
                {e.days.map((d, i) => (
                  <DayRow
                    key={d.id}
                    weekday={d.weekday}
                    name={routineText(cleanDayName(d.name), lang)}
                    exercises={d.exercises.map((x) => ({ sets: x.sets, exerciseId: x.options[0] }))}
                    last={i === e.days.length - 1}
                    onRed
                  />
                ))}
                <View style={{ marginTop: space.xs }}>
                  <Button title={k.copy} icon="copy" disabled={busy} onPress={() => copy(e)} />
                </View>
              </FocusPanel>
            </FocusBox>
          );
        })}
      </Wide>
    </ScrollView>
  );
}
