// El código se acaba de crear al entrar: la primera vez se muestra sin pedir la huella, para guardarlo de una.
let fresh = false;
export const codeIsFresh = () => {
  fresh = true;
};
/** Vale una sola vez. */
export const takeFresh = (): boolean => {
  const was = fresh;
  fresh = false;
  return was;
};
