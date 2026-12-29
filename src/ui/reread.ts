/**
 * Va dentro de un efecto que lee datos, para que se repita cuando `version` cambie aunque no la use. Con `void version` no
 * basta: React Compiler lo borra por no hacer nada, y el efecto no se repite.
 */

export function rereadOn(version: unknown) {}
