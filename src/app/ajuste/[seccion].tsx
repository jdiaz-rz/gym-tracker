// Un apartado de Ajustes en su propia pantalla.
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { contentWidth, space, useTheme } from '@/theme';
import { BackupSection } from '@/ui/backup-section';
import { Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { AlertSettings, CalendarSettings, RestSettings, SuggestSettings, TodaySettings } from '@/ui/settings-sections';

const SECTIONS = {
  descanso: { title: 'Descanso', Body: RestSettings },
  sugerencia: { title: 'Sugerencia de peso', Body: SuggestSettings },
  'cambios-hoy': { title: 'Cambios de hoy', Body: TodaySettings },
  calendario: { title: 'Calendario', Body: CalendarSettings },
  avisos: { title: 'Avisos', Body: AlertSettings },
  copia: { title: 'Copia de seguridad', Body: BackupSection },
} as const;

type SectionId = keyof typeof SECTIONS;

export default function SettingsSectionScreen() {
  const c = useTheme();
  const { seccion } = useLocalSearchParams<{ seccion: string }>();
  const section = SECTIONS[seccion as SectionId];
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}>
      <Stack.Screen options={{ title: section?.title ?? 'Ajustes' }} />
      {section ? <section.Body /> : <Txt muted>Este apartado no existe.</Txt>}
    </ScrollView>
  );
}
