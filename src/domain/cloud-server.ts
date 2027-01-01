// Lo que responde el servidor de la nube (Supabase), sin pedirlo: sesiones y fallas. Funciones puras.

/** Lo más grande que se sube. El servidor tiene el mismo límite (`fortka-servidor/sql/001-crear-copias.sql`). */
export const CLOUD_MAX_BYTES = 5_000_000;

/**
 * `internet`: no hubo respuesta. `sesion`: hay que volver a entrar. `otro-celular`: ahora sube otro. `grande`: pasa del
 * límite. `servidor`: respondió, pero no pudo.
 */
export type CloudFail = 'internet' | 'sesion' | 'otro-celular' | 'grande' | 'servidor';

export class CloudError extends Error {
  constructor(readonly why: CloudFail) {
    super(`nube: ${why}`);
  }
}

/** Lo que se guarda para seguir adentro. El pase que sirve una hora no se guarda. */
export type CloudSession = { refresh: string; user: string; email: string };
export type CloudPass = CloudSession & { access: string; /** Cuándo se vence, en milisegundos. */ until: number };

type Json = Record<string, unknown> | null;
const text = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null);

/** Se pide otro pase un minuto antes de que se venza. */
const EARLY_MS = 60_000;

/** La respuesta al entrar o al renovar. null: no trae lo necesario. */
export function readPass(body: Json, now: number): CloudPass | null {
  const user = (body?.user ?? null) as Json;
  const access = text(body?.access_token);
  const refresh = text(body?.refresh_token);
  const id = text(user?.id);
  if (!access || !refresh || !id || typeof body?.expires_in !== 'number') return null;
  return { access, refresh, user: id, email: text(user?.email) ?? '', until: now + body.expires_in * 1000 - EARLY_MS };
}

/** Por qué no dejó entrar o renovar. Muchos intentos o una caída no sacan a nadie. */
export const authFail = (status: number): CloudFail =>
  status === 400 || status === 401 || status === 403 || status === 404 ? 'sesion' : 'servidor';

/** Por qué no dejó leer o guardar. */
export function dataFail(status: number, body: Json): CloudFail {
  if (status === 413 || body?.code === '23514') return 'grande';
  if (body?.message === 'OTHER_DEVICE' || body?.message === 'NO_DEVICE') return 'otro-celular';
  return status === 401 || status === 403 ? 'sesion' : 'servidor';
}
