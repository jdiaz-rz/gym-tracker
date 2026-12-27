// Lista que se ordena arrastrando: se sostiene un renglón por su `DragHandle`, el celular vibra corto, el renglón se
// levanta y los demás se corren para abrirle espacio; con `onto`, en cambio, se intercambia con el que tiene debajo.
// Va dentro de un `DragScroll`.
import { type ReactNode, createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { Platform, Vibration, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  measure,
  scrollTo,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { EDGE, edgeSpeed, landingOf, moveTo, overOf, shiftOf, targetOf, topOf } from '@/domain/drag';
import { radius, useTheme } from '@/theme';
import { useDragScroll } from '@/ui/drag-scroll';
import { CARD_BLEED } from '@/ui/primitives';

/** Cuánto se sostiene para agarrar un renglón. */
const HOLD_MS = 300;
const SLIDE = { duration: 160 };

type Grip = {
  index: number;
  holdMs: number;
  onStart: (index: number, y: number) => void;
  onMove: (index: number, y: number) => void;
  onEnd: (index: number) => void;
};

const GripContext = createContext<Grip | null>(null);
const HeldContext = createContext(false);

/** Si este renglón es el que se lleva: el fondo se lo pone la lista. */
export const useHeld = () => useContext(HeldContext);

/** Lo que va en el `Pressable` de un `DragHandle`: al sostenerlo no cuenta como toque. */
export function useHold() {
  const grip = useContext(GripContext);
  return grip ? { onLongPress: () => {}, delayLongPress: grip.holdMs } : null;
}

/** La parte de un renglón por donde se agarra. Fuera de una `DragList` no hace nada. */
export function DragHandle({ children }: { children: ReactNode }) {
  const grip = useContext(GripContext);
  return grip ? <Handle grip={grip}>{children}</Handle> : children;
}

function Handle({ grip, children }: { grip: Grip; children: ReactNode }) {
  const { index, holdMs, onStart, onMove, onEnd } = grip;
  const pan = usePanGesture({
    activateAfterLongPress: holdMs,
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      onStart(index, e.absoluteY);
    },
    onUpdate: (e) => {
      'worklet';
      onMove(index, e.absoluteY);
    },
    onFinalize: () => {
      'worklet';
      onEnd(index);
    },
  });
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View>{children}</View>
    </GestureDetector>
  );
}

export function DragList<T>({
  items,
  keyOf,
  gap = 0,
  holdMs = HOLD_MS,
  onto,
  source,
  onLift,
  onDrop,
  children,
}: {
  items: T[];
  keyOf: (item: T) => string;
  gap?: number;
  holdMs?: number;
  /** Para intercambiar en vez de ordenar: sobre cuáles se puede soltar cada uno. Sin ninguno, no se agarra. */
  onto?: number[][];
  /** De dónde salió la lista. Al volver a leerla se olvida lo soltado: puede que no se haya guardado. */
  source?: unknown;
  /** Se levantó. Si está abierto conviene cerrarlo; a los de arriba no, porque la lista se correría bajo el dedo. */
  onLift?: (item: T) => void;
  /** Se soltó. Si quedó donde estaba, `from` y `to` son iguales. */
  onDrop: (from: number, to: number) => void;
  /** `slot`: al intercambiar, el puesto que tendría si se soltara ya. */
  children: (item: T, index: number, slot: number) => ReactNode;
}) {
  const scroll = useDragScroll();
  // El orden recién soltado, mientras llega el guardado.
  const [dropped, setDropped] = useState<{ was: string; order: string[] } | null>(null);
  const [read, setRead] = useState(source);
  const [held, setHeld] = useState<string | null>(null);
  /** Al intercambiar, sobre cuál va. */
  const [over, setOver] = useState(-1);
  const swaps = onto !== undefined;
  const keys = items.map(keyOf);
  // Ya llegó otro orden, o se volvió a leer: manda lo que hay.
  if (dropped && (dropped.was !== keys.join() || read !== source)) setDropped(null);
  if (read !== source) setRead(source);
  const order = dropped?.was === keys.join() && read === source ? dropped.order : keys;
  const shown = order.map((k) => items[keys.indexOf(k)]);
  const signature = order.join();

  /** El alto de cada renglón por su clave: al cambiar el orden no se vuelve a medir. */
  const sizes = useRef(new Map<string, number>());
  const heights = useSharedValue<number[]>([]);
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  /** Borde de arriba del que se lleva, contado desde el comienzo de la lista. */
  const top = useSharedValue(0);
  const finger = useSharedValue(0);
  /** Del dedo al borde de arriba, sin contar lo deslizado. */
  const grab = useSharedValue(0);
  const landing = useSharedValue(false);
  /** Hay un dedo llevando algo. */
  const busy = useSharedValue(false);

  // Con el orden nuevo ya puesto, nadie queda corrido.
  useLayoutEffect(() => {
    heights.set(signature.split(',').map((k) => sizes.current.get(k) ?? 0));
    from.set(-1);
    to.set(-1);
    landing.set(false);
  }, [signature, heights, from, to, landing]);
  const measured = (key: string, height: number) => {
    sizes.current.set(key, height);
    heights.set(order.map((k) => sizes.current.get(k) ?? 0));
  };

  const place = () => {
    'worklet';
    const h = heights.get();
    const i = from.get();
    const end = topOf(h.length, h, gap) - gap - (h[i] ?? 0);
    const y = Math.max(0, Math.min(end, finger.get() + scroll.offset.get() - grab.get()));
    top.set(y);
    if (!onto) return to.set(targetOf(i, y, h, gap));
    const next = overOf(i, y, h, gap, onto[i] ?? []);
    if (next === to.get()) return;
    to.set(next);
    scheduleOnRN(setOver, next);
  };

  const lift = (index: number) => {
    if (Platform.OS !== 'web') Vibration.vibrate(20);
    setHeld(order[index]);
    onLift?.(shown[index]);
  };
  const drop = (a: number, b: number) => {
    setHeld(null);
    setOver(-1);
    if (a === b || swaps) from.set(-1);
    else setDropped({ was: keys.join(), order: moveTo(order, a, b) });
    onDrop(a, b);
  };

  const roll = useFrameCallback(() => {
    'worklet';
    if (from.get() < 0 || landing.get()) return;
    const view = measure(scroll.ref);
    if (view) {
      const h = heights.get();
      const end = topOf(h.length, h, gap) - gap - (h[from.get()] ?? 0);
      const above = view.pageY + EDGE - finger.get();
      const below = finger.get() - (view.pageY + view.height - EDGE);
      // `edgeSpeed` va aparte: una función escrita aquí adentro la saca el compilador, y en el celular cierra la app.
      if (above > 0 && top.get() > 0)
        scrollTo(scroll.ref, 0, Math.max(0, scroll.offset.get() - edgeSpeed(above)), false);
      else if (below > 0 && top.get() < end) scrollTo(scroll.ref, 0, scroll.offset.get() + edgeSpeed(below), false);
    }
    place();
  }, false);
  const rolling = (on: boolean) => roll.setActive(on);

  const onStart = (index: number, y: number) => {
    'worklet';
    if (from.get() >= 0) return;
    finger.set(y);
    grab.set(y + scroll.offset.get() - topOf(index, heights.get(), gap));
    from.set(index);
    busy.set(true);
    place();
    scheduleOnRN(rolling, true);
    scheduleOnRN(lift, index);
  };
  const onMove = (index: number, y: number) => {
    'worklet';
    if (from.get() !== index || landing.get()) return;
    finger.set(y);
    place();
  };
  const onEnd = (index: number) => {
    'worklet';
    if (!busy.get() || landing.get()) return;
    busy.set(false);
    scheduleOnRN(rolling, false);
    // La lista cambió mientras se llevaba: se suelta sin mover nada.
    if (from.get() !== index) return scheduleOnRN(setHeld, null);
    landing.set(true);
    const target = to.get();
    top.set(
      withTiming(
        swaps ? topOf(target, heights.get(), gap) : landingOf(index, target, heights.get(), gap),
        SLIDE,
        () => {
          landing.set(false);
          scheduleOnRN(drop, index, target);
        },
      ),
    );
  };

  const lifted = held === null ? -1 : order.indexOf(held);
  const slotOf = (i: number) => (over < 0 ? i : i === lifted ? over : i === over ? lifted : i);

  return (
    <View style={{ gap }}>
      {shown.map((item, i) => (
        <GripContext
          key={order[i]}
          value={onto && !onto[i]?.length ? null : { index: i, holdMs, onStart, onMove, onEnd }}>
          <DragRow
            index={i}
            gap={gap}
            held={held === order[i]}
            heights={heights}
            onHeight={(h) => measured(order[i], h)}
            from={from}
            to={to}
            top={top}
            swaps={swaps}>
            {children(item, i, slotOf(i))}
          </DragRow>
        </GripContext>
      ))}
    </View>
  );
}

function DragRow({
  index,
  gap,
  held,
  heights,
  onHeight,
  from,
  to,
  top,
  swaps,
  children,
}: {
  index: number;
  gap: number;
  held: boolean;
  heights: SharedValue<number[]>;
  onHeight: (height: number) => void;
  from: SharedValue<number>;
  to: SharedValue<number>;
  top: SharedValue<number>;
  swaps: boolean;
  children: ReactNode;
}) {
  const c = useTheme();
  const style = useAnimatedStyle(() => {
    const f = from.get();
    if (f < 0) return { transform: [{ translateY: 0 }, { scale: 1 }] };
    if (f === index) {
      return { transform: [{ translateY: top.get() - topOf(index, heights.get(), gap) }, { scale: 1.02 }] };
    }
    const h = heights.get();
    const shift = !swaps
      ? shiftOf(index, f, to.get(), h, gap)
      : index === to.get()
        ? topOf(f, h, gap) - topOf(index, h, gap)
        : 0;
    return { transform: [{ translateY: withTiming(shift, SLIDE) }, { scale: 1 }] };
  });
  return (
    <Animated.View onLayout={(e) => onHeight(e.nativeEvent.layout.height)} style={[{ zIndex: held ? 1 : 0 }, style]}>
      {held ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: -CARD_BLEED,
            right: -CARD_BLEED,
            borderRadius: radius.lg,
            backgroundColor: c.light ? c.surface : '#262626',
            boxShadow: c.light ? '0 18px 40px rgba(20,20,20,0.36)' : '0 18px 40px rgba(0,0,0,0.6)',
          }}
        />
      ) : null}
      <HeldContext value={held}>{children}</HeldContext>
      {held ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: -CARD_BLEED,
            right: -CARD_BLEED,
            borderRadius: radius.lg,
            borderWidth: 2,
            borderColor: c.text,
          }}
        />
      ) : null}
    </Animated.View>
  );
}
