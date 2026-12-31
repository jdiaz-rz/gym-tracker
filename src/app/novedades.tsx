import { ScrollView } from 'react-native';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { NewsList, useNews } from '@/ui/news';
import { Card, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

export default function NewsScreen() {
  const c = useTheme();
  const t = useT();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{t.news.title}</ScreenTitle>
      <Card style={{ marginTop: space.xl, padding: space.lg }}>
        <NewsList versions={useNews()} />
      </Card>
    </ScrollView>
  );
}
