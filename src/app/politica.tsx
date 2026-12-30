import { ScrollView } from 'react-native';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { ScreenTitle } from '@/ui/primitives';
import { PolicyText } from '@/ui/privacy-policy';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

export default function PolicyScreen() {
  const c = useTheme();
  const t = useT();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle style={{ marginBottom: space.md }}>{t.privacy.policy.title}</ScreenTitle>
      <PolicyText />
    </ScrollView>
  );
}
