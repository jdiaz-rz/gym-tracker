// Un dibujo en 3D pequeño y quieto, para reconocerlo de un vistazo. Con el 3D apagado queda el icono del equipo.
import { useSQLiteContext } from 'expo-sqlite';
import { lazy, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { workedBy } from '@/db/catalog-seed';
import { OPEN_3D_KEY } from '@/db/machine-3d';
import { getSetting } from '@/db/settings';
import type { Equipment } from '@/domain/catalog';
import { machine3D } from '@/domain/machine-3d';
import { useTheme } from '@/theme';
import { equipmentIcon } from '@/ui/equipment-shapes';
import { Icon } from '@/ui/icon';
import { closedBy3D } from '@/ui/guard-3d';
import { SafeScene } from '@/ui/safe-scene';
import type { Look } from '@/ui/scene-parts';

const MachineScene = lazy(() => import('@/ui/machine-scene'));

const SIZE = { width: 112, height: 124 };

export function MachineThumb({ like, equipment }: { like: string; equipment: Equipment }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const machine = machine3D(like);
  const worked = useMemo(() => workedBy(like), [like]);
  const [on, setOn] = useState<boolean | null>(null);
  const look = useRef<Look>({ yaw: machine?.yaw ?? -0.65, pitch: 0.28, zoom: 1.1 });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    let alive = true;
    closedBy3D(db).then(async () => {
      const shown = (await getSetting(db, OPEN_3D_KEY)) !== '0';
      if (alive) setOn(shown);
    });
    return () => {
      alive = false;
    };
  }, [db]);

  return (
    <View
      style={{
        ...SIZE,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: c.panel,
        justifyContent: 'center',
        pointerEvents: 'none',
      }}>
      {machine && on ? (
        <SafeScene>
          {(guard) => (
            <MachineScene
              machine={machine}
              worked={worked}
              lookRef={look}
              redrawRef={redraw}
              playing={false}
              selected={null}
              background={c.panel}
              onDone={() => {}}
              {...guard}
            />
          )}
        </SafeScene>
      ) : on === false ? (
        <View style={{ alignItems: 'center' }}>
          <Icon name={equipmentIcon[equipment]} size={48} />
        </View>
      ) : null}
    </View>
  );
}
