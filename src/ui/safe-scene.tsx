// El dibujo en 3D con su seguro: un error al dibujar muestra un aviso, y si cierra la app, no la vuelve a cerrar.
import { useSQLiteContext } from 'expo-sqlite';
import { Component, type ReactNode, Suspense, useEffect, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { space } from '@/theme';
import { settle3D, watch3D } from '@/ui/guard-3d';
import { Txt } from '@/ui/primitives';

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Atrapa los errores al armar la escena; los de cada cuadro llegan aparte, por `onFail`. */
class Boundary extends Component<{ onFail: (e: unknown) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    this.props.onFail(e);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Lo que la escena le avisa a su seguro. */
export type Guard = { onDrawn: () => void; onFail: (e: unknown) => void };

/** `children` recibe los avisos y devuelve la escena, que debe cargarse con `lazy` (es la parte pesada). */
export function SafeScene({ children }: { children: (guard: Guard) => ReactNode }) {
  const db = useSQLiteContext();
  const k = useT().machine3d;
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const fail = (e: unknown) => setFailure(messageOf(e));

  useEffect(() => {
    let alive = true;
    // Primero queda anotado que se va a cargar; así se sabe si la app se cerró en este punto.
    watch3D(db).then(
      () => alive && setReady(true),
      (e) => alive && setFailure(messageOf(e)),
    );
    return () => {
      alive = false;
      // Al cerrarse también puede fallar: se vigila un momento más.
      watch3D(db).then(
        () => settle3D(db),
        () => {},
      );
    };
  }, [db]);

  if (failure !== null) {
    return (
      <View style={{ padding: space.lg, gap: space.xs }}>
        <Txt variant="small" muted>
          {k.failed}
        </Txt>
        <Txt variant="small" muted numberOfLines={4}>
          {failure}
        </Txt>
      </View>
    );
  }
  if (!ready) return null;
  return (
    <Boundary onFail={fail}>
      <Suspense fallback={null}>{children({ onDrawn: () => settle3D(db), onFail: fail })}</Suspense>
    </Boundary>
  );
}
