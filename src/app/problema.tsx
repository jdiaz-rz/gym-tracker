import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { ScreenTitle } from '@/ui/primitives';
import { ProblemForm } from '@/ui/problem-form';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

export default function ProblemScreen() {
  const c = useTheme();
  const t = useT();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{t.problem.title}</ScreenTitle>
      <View style={{ marginTop: space.md }}>
        <ProblemForm />
      </View>
    </ScrollView>
  );
}
