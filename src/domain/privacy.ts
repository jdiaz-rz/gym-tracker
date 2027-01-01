// La política de datos, las condiciones de uso y los permisos que pide la app. Los textos: `src/i18n/*/privacy.ts` y `terms.ts`.

export const POLICY = {
  /** De los dos textos. Sube cuando cambia algo importante: la app vuelve a pedir que se acepten. */
  version: 2,
  from: '2027-01-01',
  /** Quien responde por los datos: la ley pide el nombre de una persona o de una empresa, no el de la app. */
  responsible: 'Julián Andrés Díaz Rodríguez' as string | null,
  /** El correo de Fortka: nunca el personal. Obligatorio antes de publicarla. */
  email: 'fortka.app@gmail.com' as string | null,
};

/**
 * `datos`: sin él no se puede usar la app. `salud`: el peso, las molestias y las indicaciones, que son opcionales. `nube`:
 * guardar la copia en el servidor, que se da al entrar a la cuenta.
 */
export type ConsentId = 'datos' | 'salud' | 'nube';
export const CONSENT_VERSIONS: Record<ConsentId, number> = {
  datos: POLICY.version,
  salud: 1,
  nube: POLICY.version,
};

/** Qué aceptó y cuándo; `until`, cuándo lo retiró. */
export type Consent = { version: number; at: string; until: string | null };

export const isGiven = (id: ConsentId, c: Consent | null): boolean =>
  c !== null && c.until === null && c.version === CONSENT_VERSIONS[id];
