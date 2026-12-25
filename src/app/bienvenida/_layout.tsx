import { Stack } from 'expo-router';

import { WelcomePick } from '@/ui/welcome-pick';

// La primera vez que se abre la app: unidad, rutina y perfil. Todo se puede saltar.
export default function WelcomeLayout() {
  return (
    <WelcomePick>
      <Stack screenOptions={{ headerShown: false }} />
    </WelcomePick>
  );
}
