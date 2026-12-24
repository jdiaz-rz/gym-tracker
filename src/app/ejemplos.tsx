import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { EXAMPLES } from '@/db/example-routines';
import { routineText } from '@/db/factory-names';
import type { SeedDay, SeedRoutine } from '@/db/routine-seed';
import { createRoutine, sourceOfSeed } from '@/db/routines';
import { WEEKDAYS, cleanDayName } from '@/domain/routine';
import { useLang, useT } from '@/i18n';
import { contentWidth, radius, space, useTheme } from '@/theme';
import { BodyPair, useMuscleOf } from '@/ui/body-mini';
import { FocusBox, FocusPanel } from '@/ui/focus';
import { Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { DayCell } from '@/ui/routine-when';

// Rutinas de ejemplo: ver los días de cada una y copiar la que guste a Mis rutinas.
export default function ExamplesScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.routines.examples;
  const lang = useLang();
  const db = useSQLiteContext();
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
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
          // «Torso/Pierna – 4 días»: los días ya van al lado.
          const name = routineText(e.name, lang).replace(/\s*[–-]\s*\d+\s+\p{L}+$/u, '');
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
              <Txt variant="heading" style={{ flex: 1, fontSize: 19, lineHeight: 24 }}>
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
                        color={train ? '#5A1A1A' : '#1C1C1C'}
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
                  <ExampleDay key={d.id} day={d} last={i === e.days.length - 1} />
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

function ExampleDay({ day, last }: { day: SeedDay; last: boolean }) {
  const t = useT();
  const lang = useLang();
  const muscleOf = useMuscleOf();
  const sets = day.exercises.reduce((n, e) => n + e.sets, 0);
  return (
    <View
      style={{
        minHeight: 74,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: '#333333',
      }}>
      <Txt variant="small" muted style={{ width: 36 }}>
        {t.common.weekdaysShort[day.weekday]}
      </Txt>
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{routineText(cleanDayName(day.name), lang)}</Txt>
        <Txt variant="small" muted>
          {t.common.exercises(day.exercises.length)}, {t.common.sets(sets)}
        </Txt>
      </View>
      <BodyPair width={21} lit={new Set(day.exercises.flatMap((e) => muscleOf?.get(e.options[0]) ?? []))} />
    </View>
  );
}
