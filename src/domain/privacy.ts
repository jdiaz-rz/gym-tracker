// La política de datos y los permisos que pide la app. El texto está en `src/i18n/*/privacy.ts`.

export const POLICY = {
  /** Sube cuando cambia algo importante de lo que se explica: la app vuelve a pedir el permiso. */
  version: 1,
  from: '2026-12-29',
  /** Cómo quiere aparecer quien hace la app. Obligatorio, con el correo, antes de publicarla. */
  responsible: null as string | null,
  /** El correo de Fortka, cuando exista. */
  email: null as string | null,
};

/** `datos`: sin él no se puede usar la app. `salud`: el peso, las molestias y las indicaciones, que son opcionales. */
export type ConsentId = 'datos' | 'salud';
export const CONSENT_VERSIONS: Record<ConsentId, number> = { datos: POLICY.version, salud: 1 };

/** Qué aceptó y cuándo; `until`, cuándo lo retiró. */
export type Consent = { version: number; at: string; until: string | null };

export const isGiven = (id: ConsentId, c: Consent | null): boolean =>
  c !== null && c.until === null && c.version === CONSENT_VERSIONS[id];
