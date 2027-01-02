// Que lo que hay en pantalla no salga en capturas ni grabaciones, y en Android tampoco en la lista de apps abiertas (código
// propio en `android/` y en `ios/`). `null` donde no se puede: web y Expo Go. Se hizo aparte porque `expo-screen-capture` pide permiso para leer la galería.
import { requireOptionalNativeModule } from 'expo';

export const PrivateScreen = requireOptionalNativeModule<{ hide(on: boolean): Promise<void> }>('GymPrivateScreen');
