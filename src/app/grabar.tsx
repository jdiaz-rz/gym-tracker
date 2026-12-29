// Grabar una salida con el GPS. `deporte` para empezar una; si ya hay una en curso, se ve esa.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { isPaused } from '@/domain/recording';
import { OUTING_SPORTS, outingSport } from '@/domain/sports';
import { useRecording } from '@/gps/recorder';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { DarkScreen } from '@/ui/dark-screen';
import { LegScreen, legRunning } from '@/ui/interval-live';
import { Txt } from '@/ui/primitives';
import { RecordLive } from '@/ui/record-live';
import { RecordStart } from '@/ui/record-start';

export default function RecordScreen() {
  const { deporte } = useLocalSearchParams<{ deporte?: string }>();
  const c = useTheme();
  const t = useT();
  const recording = useRecording();
  const [dark, setDark] = useState(false);
  if (recording && dark)
    return (
      <>
        <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
        <DarkScreen recording={recording} onLeave={() => setDark(false)} />
      </>
    );
  if (recording?.intervals && legRunning(recording, isPaused(recording.rec)))
    return (
      <>
        <Stack.Screen options={{ headerShown: false, gestureEnabled: true }} />
        <LegScreen recording={recording} plan={recording.intervals} onDark={() => setDark(true)} />
      </>
    );
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { flexGrow: 1, padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl },
      ]}>
      <Stack.Screen options={{ title: t.record.title, headerShown: true, gestureEnabled: true }} />
      {recording === undefined ? (
        <Txt muted>{t.today.screen.loading}</Txt>
      ) : recording ? (
        <RecordLive recording={recording} onDark={() => setDark(true)} />
      ) : (
        <RecordStart sport={outingSport(deporte) ?? OUTING_SPORTS[0]} />
      )}
    </ScrollView>
  );
}
