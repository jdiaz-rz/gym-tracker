// Convierte una contraseña en la llave que cierra la copia (PBKDF2 con SHA-256, 256 bits). Lo hace el sistema de cada
// aparato (código propio en `android/` e `ios/`; en la web, el navegador): en JavaScript tardaría minutos.
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type PasswordKeyModule = {
  available: boolean;
  /** `password` solo con letras sin tilde, números y signos (ASCII); `salt` en base64. Devuelve la llave en hexadecimal. */
  derive(password: string, salt: string, rounds: number): Promise<string>;
};

const web: PasswordKeyModule = {
  available: globalThis.crypto?.subtle !== undefined,
  async derive(password, salt, rounds) {
    const { subtle } = globalThis.crypto;
    const secret = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const saltBytes = Uint8Array.from(atob(salt), (c) => c.charCodeAt(0));
    const bits = await subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: rounds },
      secret,
      256,
    );
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  },
};

const module = Platform.OS === 'web' ? web : requireOptionalNativeModule<PasswordKeyModule>('GymPasswordKey');

/** `null` donde no se puede: Expo Go, Android 7 y una página sin conexión segura. */
export const PasswordKey = module?.available ? module : null;
