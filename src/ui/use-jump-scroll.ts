// Al pasar solo al otro ejercicio de una biserie, la hoja abre ya en las series y no arriba del todo.
import { type ComponentRef, useRef } from 'react';
import type { LayoutChangeEvent, ScrollView } from 'react-native';

import { space } from '@/theme';

/** Sigue a las series mientras carga lo de arriba (foto, 3D, sugerencia), hasta que la persona toque la pantalla. */
export function useJumpScroll(jumped: boolean) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const following = useRef(jumped);
  return {
    scrollRef,
    onTouchStart: () => {
      following.current = false;
    },
    onSetsLayout: (e: LayoutChangeEvent) => {
      if (following.current) scrollRef.current?.scrollTo({ y: e.nativeEvent.layout.y - space.sm, animated: false });
    },
  };
}
