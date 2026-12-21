// "Esta semana: A · Próxima: B, desde el lunes 28", y el botón para repetir la de esta semana.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { getRotation, toggleRepeat } from '@/db/rotation';
import { listRoutines } from '@/db/routines';
import { type Rotation, nextChange, repeatsNextWeek, routineForWeek } from '@/domain/rotation';
import { weekStartOf } from '@/domain/week';
import { space } from '@/theme';
import { Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

export function RotationStatus({
  rotation,
  names,
  today,
  onChanged,
  showNow = true,
}: {
  rotation: Rotation;
  names: (routineId: string) => string;
  today: string;
  /** Decir cuál toca esta semana (en Semana ya se ve arriba). */
  showNow?: boolean;
  /** Si se da, muestra el botón de repetir; se llama tras tocarlo. */
  onChanged?: () => void;
}) {
  const k = useT().routines.rotation;
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);
  const ws = weekStartOf(today);
  const now = routineForWeek(rotation, ws);
  const next = nextChange(rotation, ws);
  if (!now) return null;
  const repeating = repeatsNextWeek(rotation, ws);
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="small" muted>
        {[
          showNow ? k.thisWeek(names(now)) : null,
          next ? k.next(names(next.routineId), Number(next.from.slice(8))) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Txt>
      {repeating ? (
        <Txt variant="small" muted>
          {k.repeating(names(now))}
        </Txt>
      ) : null}
      {onChanged ? (
        <View style={{ flexDirection: 'row' }}>
          <SmallButton
            title={repeating ? k.undoRepeat : k.repeat}
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              await toggleRepeat(db, today);
              setBusy(false);
              onChanged();
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

/** Turno de rutinas y nombres de las rutinas, leídos cada vez que la pantalla gana el foco. */
export function useRotation(): {
  rotation: Rotation | null;
  names: (routineId: string) => string;
  reload: () => void;
} {
  const db = useSQLiteContext();
  const [data, setData] = useState<{ rotation: Rotation | null; names: Map<string, string> }>({
    rotation: null,
    names: new Map(),
  });
  const [version, setVersion] = useState(0);
  useFocusEffect(
    useCallback(() => {
      // `version` cambia con `reload` y fuerza esta recarga.
      if (version < 0) return;
      let alive = true;
      (async () => {
        const [rotation, routines] = await Promise.all([getRotation(db), listRoutines(db)]);
        if (alive) setData({ rotation, names: new Map(routines.map((r) => [r.id, r.name])) });
      })();
      return () => {
        alive = false;
      };
    }, [db, version]),
  );
  return {
    rotation: data.rotation,
    names: (id) => data.names.get(id) ?? '',
    reload: () => setVersion((v) => v + 1),
  };
}
