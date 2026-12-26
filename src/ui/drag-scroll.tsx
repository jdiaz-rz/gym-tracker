// Pantalla que se desliza y que puede llevar adentro una lista que se arrastra (`DragList`): le presta su posición
// para que la lista baje o suba sola cuando el dedo llega al borde.
import { type ComponentProps, type ReactNode, createContext, useContext } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { type AnimatedRef, type SharedValue, useAnimatedRef, useScrollOffset } from 'react-native-reanimated';

type Scroll = { ref: AnimatedRef<Animated.ScrollView>; offset: SharedValue<number> };

const ScrollContext = createContext<Scroll | null>(null);

export function useDragScroll(): Scroll {
  const scroll = useContext(ScrollContext);
  if (!scroll) throw new Error('DragList va dentro de un DragScroll');
  return scroll;
}

type Props = Omit<ComponentProps<typeof Animated.ScrollView>, 'children'> & { children: ReactNode };

export function DragScroll({ children, ...props }: Props) {
  const ref = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(ref);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Animated.ScrollView ref={ref} scrollEventThrottle={16} {...props}>
        <ScrollContext value={{ ref, offset }}>{children}</ScrollContext>
      </Animated.ScrollView>
    </GestureHandlerRootView>
  );
}
