// El iPhone no tiene el reloj ni la copia automática, y sus avisos, su widget y su copia en la nube son otros: con esto se escoge el texto y lo que se muestra.
import { Platform } from 'react-native';

export const IPHONE = Platform.OS === 'ios';
