// Grabar una salida con el GPS. `deporte` para empezar una; si ya hay una en curso, se ve esa.
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { isPaused } from '@/domain/recording';
import { OUTING_SPORTS, outingSport } from '@/domain/sports';
import { useRecording } from '@/gps/recorder';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { LegScreen, legRunning } from '@/ui/interval-live';
import { Txt } from '@/ui/primitives';
import { RecordLive } from '@/ui/record-live';
import { RecordStart } from '@/ui/record-start';

export default function RecordScreen() {
  const { deporte } = useLocalSearchParams<{ deporte?: string }>();
  const c = useTheme();
  const t = useT();
  const recording = useRecording();
  if (recording?.intervals && legRunning(recording, isPaused(recording.rec)))
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <LegScreen recording={recording} plan={recording.intervals} />
      </>
    );
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { flexGrow: 1, padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl },
      ]}>
      <Stack.Screen options={{ title: t.record.title, headerShown: true }} />
      {recording === undefined ? (
        <Txt muted>{t.today.screen.loading}</Txt>
      ) : recording ? (
        <RecordLive recording={recording} />
      ) : (
        <RecordStart sport={outingSport(deporte) ?? OUTING_SPORTS[0]} />
      )}
    </ScrollView>
  );
}
