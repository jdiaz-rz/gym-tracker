// Lo que va debajo de `PageTabs`: las páginas ya abiertas se quedan armadas (el 3D no se carga otra vez) y la que
// entra aparece con un desliz corto.
import {
  type ReactNode,
  createContext,
  startTransition,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { space } from '@/theme';

/** Cuánto dura el cambio, igual para la página y para la raya de las pestañas. */
export const PAGE_MS = 200;
const SHIFT = 18;
/** Después de abrir la pantalla, cuánto se espera para dejar listas las páginas livianas. */
const EARLY_MS = 500;

const Showing = createContext(true);
/** Si la página donde está esto es la que se ve: lo que se mueve se detiene cuando no. */
export const useShowing = () => useContext(Showing);

export type PageOf<T extends string> = {
  value: T;
  /** Liviana: se arma por adelantado, sin esperar a que la abran. */
  early?: boolean;
  content: ReactNode;
};

export function Pages<T extends string>({ value, pages }: { value: T; pages: PageOf<T>[] }) {
  const [opened, setOpened] = useState<T[]>([value]);
  if (!opened.includes(value)) setOpened([...opened, value]);
  const [early, setEarly] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => startTransition(() => setEarly(true)), EARLY_MS);
    return () => clearTimeout(timer);
  }, []);
  const now = pages.findIndex((p) => p.value === value);
  return (
    // Lo que se sale por abajo de una página escondida no alarga la pantalla; a los lados sí llega hasta el borde.
    <View style={{ overflow: 'hidden', marginHorizontal: -space.xl }}>
      {pages.map((p, i) =>
        opened.includes(p.value) || (early && p.early) ? (
          <Page key={p.value} place={Math.sign(i - now)}>
            {p.content}
          </Page>
        ) : null,
      )}
    </View>
  );
}

/** Escondida conserva su tamaño: si quedara en cero, el 3D tendría que empezar de nuevo. */
const HIDDEN: ViewStyle = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  opacity: 0,
  pointerEvents: 'none',
  // En web, para que el teclado no llegue a sus botones.
  ...(Platform.OS === 'web' ? ({ visibility: 'hidden' } as ViewStyle) : null),
};

/** `place`: 0 si es la que se ve; -1 o 1 si queda antes o después de ella. */
function Page({ place, children }: { place: number; children: ReactNode }) {
  const shown = place === 0;
  const arrived = useSharedValue(1);
  const side = useSharedValue(0);
  const last = useRef(place);
  // Antes de pintar, para que no se alcance a ver entera y luego aparezca.
  useLayoutEffect(() => {
    if (shown && last.current !== 0) {
      side.set(last.current);
      arrived.set(0);
      arrived.set(withTiming(1, { duration: PAGE_MS }));
    }
    last.current = place;
  }, [shown, place, arrived, side]);
  const entering = useAnimatedStyle(() => ({
    opacity: arrived.get(),
    transform: [{ translateX: (1 - arrived.get()) * side.get() * SHIFT }],
  }));
  return (
    <View
      // Sin esto, Android quita y pone el contenedor en cada cambio y vuelve a pintar todos los dibujos (400 ms).
      collapsable={false}
      style={shown ? null : HIDDEN}
      aria-hidden={!shown}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}>
      <Animated.View style={[{ paddingHorizontal: space.xl }, entering]}>
        <Showing.Provider value={shown}>{children}</Showing.Provider>
      </Animated.View>
    </View>
  );
}
