// El mensaje de «Contar un problema». Lleva lo que la persona escribió y los datos del celular; nada de sus entrenos.
import type { Dict } from '@/i18n/es';

export type LastError = {
  why: string;
  /** Fecha y hora de este celular. */
  at: string;
  /** La pantalla, sin el dato que lleve su dirección: `ejercicio/[id]`. */
  where: string;
};

export type Phone = { version: string | null; model: string | null; system: string | null };

/** Qué clase de problema es. */
export const PROBLEMS = ['cerro', 'guardar', 'ver', 'otra'] as const;
export type ProblemKind = (typeof PROBLEMS)[number];

/** Un error puede traer medio programa adentro: con el comienzo alcanza. */
const LONGEST = 400;

/** Por partes, para mostrarlo tal como se manda. */
export type ProblemMessage = { title: string; text: string; facts: string };

export function problemMessage(
  kind: ProblemKind | null,
  text: string,
  phone: Phone,
  error: LastError | null,
  t: Dict,
): ProblemMessage {
  const k = t.problem.message;
  const why = error && (error.why.length > LONGEST ? `${error.why.slice(0, LONGEST)}…` : error.why);
  return {
    title: k.title,
    text: [kind && kind !== 'otra' ? `${t.problem.kinds[kind]}.` : '', text.trim()].filter(Boolean).join(' '),
    facts: [
      [k.version(phone.version ?? '?'), phone.model, phone.system].filter(Boolean).join(', '),
      error ? `${k.error(error.at, error.where)}\n${why}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

/** El correo ya escrito, para la app de correo del celular: la persona lo ve y lo manda desde ahí. */
export function mailLink(email: string, m: ProblemMessage): string {
  const body = [m.text, m.facts].filter(Boolean).join('\n\n').replace(/\r?\n/g, '\r\n');
  return `mailto:${email}?subject=${encodeURIComponent(m.title)}&body=${encodeURIComponent(body)}`;
}

export const wholeMessage = (m: ProblemMessage) => [m.title, m.text, m.facts].filter(Boolean).join('\n\n');
