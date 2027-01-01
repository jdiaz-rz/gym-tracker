import { useT } from '@/i18n';
import { NewsList, useNews } from '@/ui/news';
import { Page } from '@/ui/page';

export default function NewsScreen() {
  return (
    <Page title={useT().news.title}>
      <NewsList versions={useNews()} />
    </Page>
  );
}
