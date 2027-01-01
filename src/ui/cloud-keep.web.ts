// En la web no hay dónde guardar una sesión con cuidado: dura lo que dure la página. Solo sirve para probar.
const box = new Map<string, string>();

export const CAN_KEEP = false;
export const keep = async (key: string, value: string) => void box.set(key, value);
export const kept = async (key: string) => box.get(key) ?? null;
export const drop = async (key: string) => void box.delete(key);
