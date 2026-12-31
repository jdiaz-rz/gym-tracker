// El mensaje de «Contar un problema». Lleva lo que la persona escribió y los datos del celular; nada de sus entrenos.
import type { Dict } from '@/i18n/es';

export type LastError = {
  why: string;
  /** Fecha y hora de este celular. */
  at: string;
  /** La pantalla, sin el dato que lleve su dirección: `ejercicio/[id]`. */
  where: string;
};

export type Phone = {
  version: string | null;
  built: string | null;
  model: string | null;
  system: string | null;
  language: string;
};

/** Un error puede traer medio programa adentro: con el comienzo alcanza. */
const LONGEST = 400;

export function problemMessage(text: string, phone: Phone, error: LastError | null, t: Dict): string {
  const k = t.problem.message;
  const facts = [
    k.version(phone.version ?? '?', phone.built),
    phone.model && k.model(phone.model),
    phone.system && k.system(phone.system),
    k.language(phone.language),
  ];
  const why = error && (error.why.length > LONGEST ? `${error.why.slice(0, LONGEST)}…` : error.why);
  return [
    k.title,
    text.trim(),
    facts.filter(Boolean).join('\n'),
    error ? `${k.error(error.at, error.where)}\n${why}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}
