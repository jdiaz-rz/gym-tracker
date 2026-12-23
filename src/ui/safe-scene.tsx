// El dibujo en 3D con su seguro: un error al dibujar muestra un aviso, y si cierra la app, no la vuelve a cerrar.
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { Component, type ReactNode, Suspense, useEffect, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { markLoading3D, recoverFrom3D } from '@/db/machine-3d';
import { space } from '@/theme';
import { Txt } from '@/ui/primitives';

/** Lo que se espera después de dibujar o de cerrar el 3D para dar por hecho que todo salió bien. */
const SETTLE_MS = 1500;
let settling: ReturnType<typeof setTimeout> | undefined;

async function watch(db: SQLiteDatabase): Promise<void> {
  clearTimeout(settling);
  await markLoading3D(db, true);
}

function settle(db: SQLiteDatabase): void {
  clearTimeout(settling);
  settling = setTimeout(() => void markLoading3D(db, false).catch(() => {}), SETTLE_MS);
}

let recovery: Promise<boolean> | undefined;
/** Se mira una sola vez por cada vez que se abre la app, antes de mostrar el primer 3D. */
export function closedBy3D(db: SQLiteDatabase): Promise<boolean> {
  recovery ??= recoverFrom3D(db).catch(() => false);
  return recovery;
}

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
    watch(db).then(
      () => alive && setReady(true),
      (e) => alive && setFailure(messageOf(e)),
    );
    return () => {
      alive = false;
      // Al cerrarse también puede fallar: se vigila un momento más.
      watch(db).then(
        () => settle(db),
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
      <Suspense fallback={null}>{children({ onDrawn: () => settle(db), onFail: fail })}</Suspense>
    </Boundary>
  );
}
