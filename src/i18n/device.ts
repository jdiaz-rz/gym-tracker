// El iPhone no tiene el widget, el reloj, la cuenta en la pantalla bloqueada ni la copia automática, y sus avisos y su
// copia en la nube son otros: con esto se escoge el texto y lo que se muestra.
import { Platform } from 'react-native';

export const IPHONE = Platform.OS === 'ios';
