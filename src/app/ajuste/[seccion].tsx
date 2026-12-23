// Un apartado de Ajustes en su propia pantalla.
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupSection } from '@/ui/backup-section';
import { DeloadSettings } from '@/ui/deload-ui';
import { DiscomfortSection } from '@/ui/discomfort-section';
import { GpsTestSection } from '@/ui/gps-test-section';
import { PlateSettings } from '@/ui/plates';
import { Txt, ScreenTitle } from '@/ui/primitives';
import { ProfileSection } from '@/ui/profile-section';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import {
  AlertSettings,
  CalendarSettings,
  LanguageSettings,
  Machine3DSettings,
  RestSettings,
  SuggestSettings,
  TodaySettings,
} from '@/ui/settings-sections';

const SECTIONS = {
  perfil: ProfileSection,
  molestias: DiscomfortSection,
  idioma: LanguageSettings,
  descanso: RestSettings,
  sugerencia: SuggestSettings,
  'cambios-hoy': TodaySettings,
  calendario: CalendarSettings,
  avisos: AlertSettings,
  descarga: DeloadSettings,
  'maquinas-3d': Machine3DSettings,
  discos: PlateSettings,
  copia: BackupSection,
  'prueba-gps': GpsTestSection,
} as const;

type SectionId = keyof typeof SECTIONS;

export default function SettingsSectionScreen() {
  const c = useTheme();
  const t = useT();
  const { seccion } = useLocalSearchParams<{ seccion: string }>();
  const id = seccion in SECTIONS ? (seccion as SectionId) : null;
  const Body = id ? SECTIONS[id] : null;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen options={{ title: id ? t.settings.sections[id] : t.titles.settings }} />
      <ScreenTitle style={{ marginBottom: space.lg }}>{id ? t.settings.sections[id] : t.titles.settings}</ScreenTitle>
      {Body ? <Body /> : <Txt muted>{t.settings.missing}</Txt>}
    </ScrollView>
  );
}
