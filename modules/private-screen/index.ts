// Que lo que hay en pantalla no salga en capturas ni en la lista de apps abiertas, en Android (código propio en `android/`).
// `null` donde no se puede: web, iOS y Expo Go. Se hizo aparte porque `expo-screen-capture` pide permiso para leer la galería.
import { requireOptionalNativeModule } from 'expo';

export const PrivateScreen = requireOptionalNativeModule<{ hide(on: boolean): Promise<void> }>('GymPrivateScreen');
