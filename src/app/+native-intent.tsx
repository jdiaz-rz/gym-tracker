// Las direcciones con que otras apps abren Fortka. Al compartirle un archivo llega una que no es de ninguna pantalla.
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  // Con la hora, compartir otro archivo con la pantalla ya abierta también se nota.
  return /^\w+:\/+expo-sharing\b/.test(path) ? `/ruta?de=${Date.now()}` : path;
}
