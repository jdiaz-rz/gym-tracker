// Un enlace a una pantalla que ya no existe lleva al inicio, en vez de a la página de error en inglés de Expo.
import { Redirect } from 'expo-router';

export default function NotFound() {
  return <Redirect href="/" />;
}
