import { useT } from '@/i18n';
import { Page } from '@/ui/page';
import { ProblemForm } from '@/ui/problem-form';

export default function ProblemScreen() {
  return (
    <Page typing title={useT().problem.title}>
      <ProblemForm />
    </Page>
  );
}
