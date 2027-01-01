import { Account } from '@/ui/account';
import { useCameFrom } from '@/ui/screen-header';

export default function AccountScreen() {
  return <Account back={useCameFrom('cuenta')} />;
}
