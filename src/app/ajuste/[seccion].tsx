// Un apartado de Ajustes en su propia pantalla.
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { AlertSettings } from '@/ui/alert-settings';
import { DeloadSettings } from '@/ui/deload-ui';
import { DiscomfortSection } from '@/ui/discomfort-section';
import { PlateSettings } from '@/ui/plates';
import { Txt, ScreenTitle } from '@/ui/primitives';
import { ProfileSection } from '@/ui/profile-section';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RestSettings } from '@/ui/settings-sections';
import { WatchSettings } from '@/ui/watch-settings';

const SECTIONS = {
  perfil: ProfileSection,
  molestias: DiscomfortSection,
  descanso: RestSettings,
  avisos: AlertSettings,
  descarga: DeloadSettings,
  discos: PlateSettings,
  reloj: WatchSettings,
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
      {id === 'descarga' ? (
        <Txt muted style={{ marginTop: -space.xs, marginBottom: space.lg }}>
          {t.routines.deload.intro}
        </Txt>
      ) : null}
      {Body ? <Body /> : <Txt muted>{t.settings.missing}</Txt>}
    </ScrollView>
  );
}
