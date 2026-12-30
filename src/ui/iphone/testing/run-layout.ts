// Solo para las pruebas: corre una tarjeta como lo hace el iPhone, desde su texto, y devuelve qué piezas puso.
export type Piece = { type: string; props: Record<string, unknown> & { children?: unknown; modifiers?: Modifier[] } };
export type Modifier = { name: string; args: unknown[] };

const isPiece = (x: unknown): x is { type: unknown; props: Piece['props'] } =>
  typeof x === 'object' && x !== null && 'type' in x && 'props' in x;

/** Quita lo vacío y resuelve las piezas hechas de otras. */
function settle(node: unknown): unknown {
  if (Array.isArray(node))
    return node
      .flat(9)
      .map(settle)
      .filter((x) => x !== null && x !== undefined && x !== false);
  if (!isPiece(node)) return node;
  if (typeof node.type === 'function') return settle(node.type(node.props));
  return { type: node.type, props: { ...node.props, children: settle([node.props.children]) } };
}

/** `known`: los nombres que allá existen; con otro, la tarjeta saldría vacía. */
export function runLayout<T>(
  layout: unknown,
  props: T,
  env: object,
  known?: Set<string>,
): Record<string, Piece | null> {
  const scope = new Proxy(
    {},
    {
      has: (_, key) => typeof key === 'string' && !(key in globalThis),
      get: (_, key) => {
        if (typeof key !== 'string') return undefined;
        if (/^_?jsxs?$/.test(key)) return (type: unknown, p: object) => ({ type, props: p });
        if (known && !known.has(key)) throw new Error(`El iPhone no conoce «${key}»`);
        return /^[A-Z]/.test(key) ? key : (...args: unknown[]) => ({ name: key, args });
      },
    },
  );
  const run = new Function('scope', `with (scope) { return (${String(layout)}); }`)(scope);
  // Lo que recibe viaja escrito.
  const out = run(JSON.parse(JSON.stringify(props)), env);
  if (isPiece(out)) return { widget: settle(out) as Piece };
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, (settle(v) ?? null) as Piece | null]));
}

/** Todo lo escrito, en orden. */
export function wordsOf(node: unknown): string[] {
  if (Array.isArray(node)) return node.flatMap(wordsOf);
  if (typeof node === 'string') return [node];
  return isPiece(node) ? wordsOf(node.props.children) : [];
}
