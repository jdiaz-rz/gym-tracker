// La ventana de «Entrar con Google» de Android (código propio en `android/`). Devuelve el pase que comprueba el servidor;
// la app no ve la contraseña ni puede entrar a nada más de la cuenta.
import { requireOptionalNativeModule } from 'expo';

/** `sin-cuenta`: el celular no tiene ninguna cuenta. `sin-servicios`: le faltan los servicios de Google. */
export type GoogleProblem = 'sin-cuenta' | 'sin-servicios' | 'otro';

type GoogleSignInModule = {
  /** `nonce` ya resumido. null: la persona cerró la ventana. */
  ask(clientId: string, nonce: string): Promise<{ token: string } | { problem: GoogleProblem } | null>;
  /** La próxima vez vuelve a preguntar con cuál cuenta. */
  forget(): Promise<void>;
};

/** `null` en iPhone, en la web y en Expo Go. */
export const GoogleSignIn = requireOptionalNativeModule<GoogleSignInModule>('GymGoogleSignIn');
