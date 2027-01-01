// Dónde se guarda la sesión de la nube: en el llavero del iPhone o en el almacén cifrado de Android, y no en la base, para
// que no viaje en una copia ni en la de Google o Apple. En la web no hay un lugar así: no se guarda (`cloud-keep.web.ts`).
import * as SecureStore from 'expo-secure-store';

// Al salir de la app el celular se puede bloquear mientras sube: tiene que poderse leer.
const OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

export const CAN_KEEP = true;
export const keep = (key: string, value: string) => SecureStore.setItemAsync(key, value, OPTIONS);
export const kept = (key: string) => SecureStore.getItemAsync(key, OPTIONS);
export const drop = (key: string) => SecureStore.deleteItemAsync(key, OPTIONS);
