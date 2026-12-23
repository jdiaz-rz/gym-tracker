// El cuerpo de Progreso, en la versión que se elija: cada músculo va del gris al rojo según sus series de los
// últimos 7 días y al tocar uno sale su tarjeta.
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { BODY_3D_KEY } from '@/db/machine-3d';
import { type MuscleWork, loadMuscleWork } from '@/db/muscle-work';
import type { ExerciseRecord } from '@/db/progress';
import { getSetting, setSetting } from '@/db/settings';
import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { type WorkLevel, levelOf } from '@/domain/muscle-work';
import { radius, space, touch, useTheme } from '@/theme';
import { BodyFlat, FLAT_PLAIN } from '@/ui/body-flat';
import { BodyTurn } from '@/ui/body-turn';
import { MuscleCard } from '@/ui/muscle-card';
import { Chip, Txt } from '@/ui/primitives';
import { closedBy3D } from '@/ui/safe-scene';

const HEIGHT = 420;
const LEVEL_COLORS: Record<WorkLevel, string> = { 0: '#5A5A5A', 1: '#6E2B2B', 2: '#9C2222', 3: '#D92B2B' };
/** En el 2D lo que no se ha trabajado va del mismo gris que el resto del cuerpo, como en el diseño. */
const FLAT_COLORS = { ...LEVEL_COLORS, 0: FLAT_PLAIN };
const LEVELS: WorkLevel[] = [0, 1, 2, 3];

/** Versiones del cuerpo: plano, como en el diseño de Julián, o en 3D. */
const VIEWS = ['plano', 'dibujo'] as const;
export type BodyView = (typeof VIEWS)[number];
const VIEW_KEY = 'body_view';
const isView = (v: string | null): v is BodyView => VIEWS.some((x) => x === v);

type State = { work: Record<Muscle, MuscleWork>; view: BodyView; on3D: boolean };

export function BodySection({ records, today }: { records: ExerciseRecord[]; today: string }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const k = useT().body3d;
  const [state, setState] = useState<State | null>(null);
  const [selected, setSelected] = useState<Muscle | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      closedBy3D(db).then(async () => {
        const view = await getSetting(db, VIEW_KEY);
        // Si el 3D llegó a cerrar la app, queda apagado hasta que se pida.
        const on3D = (await getSetting(db, BODY_3D_KEY)) !== '0';
        const work = await loadMuscleWork(db, today);
        if (alive) setState({ work, view: isView(view) ? view : 'dibujo', on3D });
      });
      return () => {
        alive = false;
      };
    }, [db, today]),
  );
  if (state === null) return <View style={{ height: HEIGHT }} />;

  const { work, view, on3D } = state;
  const levels = view === 'plano' ? FLAT_COLORS : LEVEL_COLORS;
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, levels[levelOf(work[m])]])) as Record<Muscle, string>;
  const select = (m: Muscle | null) => setSelected((now) => (m === now ? null : m));
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {VIEWS.map((v) => (
          <Chip
            key={v}
            label={k.views[v]}
            selected={v === view}
            onPress={() => {
              setState({ ...state, view: v });
              setSetting(db, VIEW_KEY, v);
            }}
          />
        ))}
      </View>
      {view === 'plano' || on3D ? (
        <View style={{ height: HEIGHT, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.surface }}>
          {view === 'plano' ? (
            <BodyFlat colors={colors} selected={selected} onSelect={select} label={k.a11y} />
          ) : (
            <BodyTurn colors={colors} selected={selected} onSelect={select} />
          )}
        </View>
      ) : (
        <Off
          onShow={() => {
            setState({ ...state, on3D: true });
            setSetting(db, BODY_3D_KEY, '1');
          }}
        />
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs }}>
        {LEVELS.map((l) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 }}>
            <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: levels[l] }} />
            <Txt variant="small" muted>
              {k.levels[l]}
            </Txt>
          </View>
        ))}
      </View>
      {selected ? (
        <MuscleCard
          muscle={selected}
          work={work[selected]}
          records={records}
          onExercises={() => router.navigate({ pathname: '/ejercicios', params: { musculo: selected } })}
        />
      ) : (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {view === 'plano' ? k.hintFlat : k.hint}
        </Txt>
      )}
    </View>
  );
}

function Off({ onShow }: { onShow: () => void }) {
  const c = useTheme();
  const k = useT().body3d;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={onShow}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch }}>
        <Ionicons name="body-outline" size={20} color={c.textMuted} />
        <Txt variant="small" muted>
          {k.show}
        </Txt>
      </Pressable>
      <Txt variant="small" style={{ color: c.textFaint }}>
        {k.closedApp}
      </Txt>
    </View>
  );
}
