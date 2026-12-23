// El cuerpo de Progreso: se gira con el dedo, cada músculo va del gris al rojo según sus series de los últimos
// 7 días y al tocar uno sale su tarjeta.
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { lazy, useCallback, useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';

import { useT } from '@/i18n';
import { BODY_3D_KEY } from '@/db/machine-3d';
import { type MuscleWork, loadMuscleWork } from '@/db/muscle-work';
import type { ExerciseRecord } from '@/db/progress';
import { getSetting, setSetting } from '@/db/settings';
import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { type WorkLevel, levelOf } from '@/domain/muscle-work';
import { radius, space, touch, useTheme } from '@/theme';
import type { Pick } from '@/ui/body-scene';
import { MuscleCard } from '@/ui/muscle-card';
import { Txt } from '@/ui/primitives';
import { SafeScene, closedBy3D } from '@/ui/safe-scene';
import type { Look } from '@/ui/scene-parts';
import { SmallButton } from '@/ui/today-editor';

// La parte pesada del 3D no se carga hasta que se muestra el cuerpo.
const BodyScene = lazy(() => import('@/ui/body-scene'));

const HEIGHT = 420;
/** Un poco de lado: se nota que tiene volumen. */
const FRONT: Look = { yaw: -0.3, pitch: 0.04, zoom: 1 };
const BACK: Look = { ...FRONT, yaw: Math.PI - 0.3 };
const LEVEL_COLORS: Record<WorkLevel, string> = { 0: '#5A5A5A', 1: '#6E2B2B', 2: '#9C2222', 3: '#D92B2B' };
const LEVELS: WorkLevel[] = [0, 1, 2, 3];
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function BodySection({ records, today }: { records: ExerciseRecord[]; today: string }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const k = useT().body3d;
  const [work, setWork] = useState<Record<Muscle, MuscleWork> | null>(null);
  // Si el 3D llegó a cerrar la app, queda apagado hasta que se pida.
  const [on, setOn] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      closedBy3D(db).then(async () => {
        const [flag, w] = [await getSetting(db, BODY_3D_KEY), await loadMuscleWork(db, today)];
        if (!alive) return;
        setOn(flag !== '0');
        setWork(w);
      });
      return () => {
        alive = false;
      };
    }, [db, today]),
  );
  if (on === null || work === null) return <View style={{ height: HEIGHT }} />;
  if (on) return <Figure work={work} records={records} />;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setOn(true);
          setSetting(db, BODY_3D_KEY, '1');
        }}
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

function Figure({ work, records }: { work: Record<Muscle, MuscleWork>; records: ExerciseRecord[] }) {
  const c = useTheme();
  const t = useT();
  const k = t.body3d;
  const [selected, setSelected] = useState<Muscle | null>(null);
  const [back, setBack] = useState(false);
  const look = useRef<Look>({ ...FRONT });
  const from = useRef<Look>({ ...FRONT });
  const size = useRef({ width: 1, height: 1 });
  const redraw = useRef<() => void>(() => {});
  const pick = useRef<Pick>(() => null);

  const turn = () => {
    look.current = { ...(back ? FRONT : BACK) };
    setBack(!back);
    redraw.current();
  };
  // De lado gira el cuerpo; hacia arriba o abajo se sigue moviendo la pantalla.
  const pan = usePanGesture({
    disableReanimated: true,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: () => {
      from.current = { ...look.current };
    },
    onUpdate: (e) => {
      look.current.yaw = from.current.yaw - e.translationX * 0.012;
      look.current.pitch = clamp(from.current.pitch + e.translationY * 0.006, -0.3, 0.7);
      redraw.current();
    },
    onDeactivate: () => setBack(Math.cos(look.current.yaw) < 0),
  });
  const tap = useTapGesture({
    disableReanimated: true,
    maxDistance: 8,
    onActivate: (e) => {
      const m = pick.current(e.x / size.current.width, e.y / size.current.height);
      setSelected((now) => (m === now ? null : m));
    },
  });
  const gestures = useSimultaneousGestures(pan, tap);
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, LEVEL_COLORS[levelOf(work[m])]])) as Record<Muscle, string>;

  return (
    <View style={{ gap: space.md }}>
      <GestureHandlerRootView style={{ height: HEIGHT, borderRadius: radius.lg, overflow: 'hidden' }}>
        <GestureDetector gesture={gestures} touchAction="pan-y">
          <View
            style={{ flex: 1 }}
            onLayout={(e: LayoutChangeEvent) => {
              size.current = e.nativeEvent.layout;
            }}
            accessible
            accessibilityRole="image"
            accessibilityLabel={k.a11y}>
            {/* El dibujo no recibe toques: los maneja el gesto de arriba y así la pantalla se puede deslizar. */}
            <View style={{ flex: 1, pointerEvents: 'none' }}>
              <SafeScene>
                {(guard) => (
                  <BodyScene
                    colors={colors}
                    selected={selected}
                    lookRef={look}
                    redrawRef={redraw}
                    pickRef={pick}
                    background={c.surface}
                    {...guard}
                  />
                )}
              </SafeScene>
            </View>
          </View>
        </GestureDetector>
        <View style={{ position: 'absolute', right: space.sm, top: space.sm }}>
          <SmallButton title={back ? k.seeFront : k.seeBack} onPress={turn} />
        </View>
      </GestureHandlerRootView>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs }}>
        {LEVELS.map((l) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 }}>
            <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: LEVEL_COLORS[l] }} />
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
          {k.hint}
        </Txt>
      )}
    </View>
  );
}
