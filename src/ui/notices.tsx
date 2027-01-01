// Los avisos de una pantalla, juntos en una tarjeta: cada uno es un renglón, y solo el más importante sale abierto.
import { type ReactNode, createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { space, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Card, CheckMark, Txt } from '@/ui/primitives';

/** Así van en la tarjeta (y así deben ir en la pantalla), de más a menos importante. */
const ORDER = [
  'dia_sin_hacer',
  'estancado',
  'molestia',
  'nota',
  'descarga',
  'nube',
  'copia_fallida',
  'copia_sola',
  'copia',
  'anio',
  'mes',
] as const;
export type NoticeId = (typeof ORDER)[number];
/** Cuál sale abierto: algo que falló va antes que una pregunta o una idea. */
const FIRST_OPEN: readonly NoticeId[] = ['dia_sin_hacer', 'copia_fallida', ...ORDER];

type Shown = Partial<Record<NoticeId, boolean>>;
type Stack = {
  /** Los que hay ahora; true si tienen algo que abrir. */
  shown: Shown;
  open: NoticeId | undefined;
  toggle: (id: NoticeId) => void;
  set: (id: NoticeId, opens: boolean | null) => void;
};
const StackContext = createContext<Stack | null>(null);

/** `flush`: sin espacio encima, si ya lo pone la pantalla. */
export function NoticeStack({ flush, children }: { flush?: boolean; children: ReactNode }) {
  const [shown, setShown] = useState<Shown>({});
  /** Lo que se abrió a mano; null es que se cerró todo. */
  const [picked, setPicked] = useState<NoticeId | null | undefined>(undefined);
  const set = useCallback(
    (id: NoticeId, opens: boolean | null) =>
      setShown((now) => {
        const { [id]: _, ...rest } = now;
        return opens === null ? rest : { ...rest, [id]: opens };
      }),
    [],
  );
  const first = FIRST_OPEN.find((id) => shown[id]);
  // Si ya no está el que se abrió, vuelve a salir abierto el más importante.
  const open = picked === null ? undefined : picked && shown[picked] ? picked : first;
  const value = useMemo(
    () => ({ shown, open, set, toggle: (id: NoticeId) => setPicked(id === open ? null : id) }),
    [shown, open, set],
  );
  const some = Object.keys(shown).length > 0;
  return (
    <StackContext value={value}>
      <Card style={{ display: some ? 'flex' : 'none', marginTop: flush ? 0 : space.md, paddingHorizontal: space.lg }}>
        {children}
      </Card>
    </StackContext>
  );
}

/** El puesto de un aviso: lo cuenta en la tarjeta y le pone la raya de encima si no es el primero. */
export function NoticeSlot({ id, opens = false, children }: { id: NoticeId; opens?: boolean; children: ReactNode }) {
  const c = useTheme();
  const stack = use(StackContext)!;
  const { set } = stack;
  useEffect(() => {
    set(id, opens);
    return () => set(id, null);
  }, [set, id, opens]);
  const top = ORDER.find((x) => stack.shown[x] !== undefined);
  return <View style={{ borderTopWidth: top === id || !top ? 0 : 1, borderTopColor: c.border }}>{children}</View>;
}

export function Notice({
  id,
  icon,
  title,
  detail,
  warn,
  done,
  children,
}: {
  id: NoticeId;
  icon: IconName;
  title: string;
  detail?: string;
  /** Hay algo por decidir o algo falló: va en amarillo. */
  warn?: boolean;
  /** Ya quedó: en lugar del icono, un chulo. */
  done?: boolean;
  /** Lo que sale al abrirlo; sin esto no se abre. */
  children?: ReactNode;
}) {
  const c = useTheme();
  const { open, toggle } = use(StackContext)!;
  const opens = Boolean(children);
  const on = open === id;
  const head = (
    <>
      {done ? (
        <CheckMark on size={30} />
      ) : (
        <Icon name={icon} size={30} color={warn ? c.warning : undefined} mono={warn} />
      )}
      <View style={{ flex: 1, gap: 1 }}>
        <Txt accessibilityRole="header" variant="subheading">
          {title}
        </Txt>
        {detail ? (
          <Txt variant="small" style={{ color: warn ? c.warning : c.textMuted }}>
            {detail}
          </Txt>
        ) : null}
      </View>
    </>
  );
  const row = {
    minHeight: 68,
    paddingVertical: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  } as const;
  return (
    <NoticeSlot id={id} opens={opens}>
      {opens ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: on }}
          onPress={() => toggle(id)}
          style={({ pressed }) => [row, { opacity: pressed ? 0.6 : 1 }]}>
          {head}
          <Icon name={on ? 'up' : 'down'} size={18} color={c.textMuted} mono />
        </Pressable>
      ) : (
        <View accessibilityLiveRegion={done ? 'polite' : 'none'} style={row}>
          {head}
        </View>
      )}
      {on && opens ? <View style={{ paddingTop: space.xs, paddingBottom: space.lg, gap: 14 }}>{children}</View> : null}
    </NoticeSlot>
  );
}

/** Lo que explica un aviso abierto. */
export function NoticeText({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <Txt style={{ color: c.textSoft }}>{children}</Txt>;
}

/** Dos botones lado a lado. */
export function Pair({ children }: { children: [ReactNode, ReactNode] }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {children.map((child, i) =>
        child ? (
          <View key={i} style={{ flex: 1 }}>
            {child}
          </View>
        ) : null,
      )}
    </View>
  );
}
