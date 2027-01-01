// El iPhone no tiene el reloj, y sus avisos, su widget y su copia en la nube son otros: con esto se escoge el texto y lo que se muestra.
import { Platform } from 'react-native';

export const IPHONE = Platform.OS === 'ios';

/** Esta app ofrece la cuenta. En iPhone todavía no, y tampoco si se armó sin el cliente de Google. */
export const ACCOUNTS = !IPHONE && !!process.env.EXPO_PUBLIC_GOOGLE_CLIENT;
