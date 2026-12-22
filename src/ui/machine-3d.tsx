// "Ver en 3D": la máquina de una variante, para girarla con el dedo, ver su movimiento y ubicar cada ajuste.
// En la ficha sale completa; en la hoja de hoy, pequeña y sin botones hasta que se toca. Cada sitio se apaga aparte.
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Component, type ReactNode, Suspense, lazy, useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';

import { useT } from '@/i18n';
import type { MachineInfo } from '@/db/machine';
import { getSetting, setSetting } from '@/db/settings';
import type { MachineSetting } from '@/domain/machine';
import { type Machine3D, PART_SETTING, type PartId, machine3D } from '@/domain/machine-3d';
import { radius, space, touch, useTheme } from '@/theme';
import { MachineCard } from '@/ui/machine-card';
import type { Look } from '@/ui/machine-scene';
import { Chip, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

// La parte pesada del 3D no se carga hasta que se muestra una máquina.
const MachineScene = lazy(() => import('@/ui/machine-scene'));

/** Mostrarla sin tocar nada, en la ficha y en la hoja de hoy. */
export const OPEN_3D_KEY = 'machine_3d_open';
export const SHEET_3D_KEY = 'machine_3d_sheet';

const HEIGHT = 260;
const SMALL_HEIGHT = 130;
const START: Look = { yaw: -0.65, pitch: 0.28, zoom: 1 };
/** Pequeña no se mueve, así que puede llenar más el cuadro. */
const START_SMALL: Look = { ...START, zoom: 1.15 };
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Si el celular no puede con el 3D, se avisa en vez de tumbar la pantalla. */
class SafeScene extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Foto y ajustes de la máquina con su 3D debajo, si tiene. */
export function MachineBlock({ variantId, inSheet = false }: { variantId: string; inSheet?: boolean }) {
  const [info, setInfo] = useState<MachineInfo | null>(null);
  const machine = machine3D(variantId);
  return (
    <View style={{ gap: inSheet ? space.sm : space.md }}>
      <MachineCard variantId={variantId} onInfo={setInfo} />
      {machine && info ? <View3D machine={machine} info={info} inSheet={inSheet} /> : null}
    </View>
  );
}

function View3D({ machine, info, inSheet }: { machine: Machine3D; info: MachineInfo; inSheet: boolean }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const k = useT().machine3d;
  const key = inSheet ? SHEET_3D_KEY : OPEN_3D_KEY;
  // Lo que dice Ajustes (null mientras carga) y lo que se tocó aquí.
  const [auto, setAuto] = useState<boolean | null>(null);
  const [open, setOpen] = useState<boolean | null>(null);
  const [turnedOff, setTurnedOff] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getSetting(db, key).then((v) => alive && setAuto(v !== '0'));
      return () => {
        alive = false;
      };
    }, [db, key]),
  );
  if (auto === null) return null;

  // En la hoja, la foto de la persona va primero: con foto, el 3D espera al botón.
  const byItself = auto && !(inSheet && info.photo);
  if (open ?? byItself) {
    return (
      <Viewer
        machine={machine}
        settings={info.settings}
        canShrink={inSheet}
        startBig={!inSheet || open === true}
        onHide={() => {
          setOpen(false);
          if (!byItself) return;
          setAuto(false);
          setTurnedOff(true);
          setSetting(db, key, '0');
        }}
      />
    );
  }
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch }}>
        <Ionicons name="cube-outline" size={20} color={c.textMuted} />
        <Txt variant="small" muted>
          {k.show}
        </Txt>
      </Pressable>
      {turnedOff ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {k.hidden}
        </Txt>
      ) : null}
    </View>
  );
}

function Viewer({
  machine,
  settings,
  canShrink,
  startBig,
  onHide,
}: {
  machine: Machine3D;
  settings: MachineSetting[];
  canShrink: boolean;
  startBig: boolean;
  onHide: () => void;
}) {
  const c = useTheme();
  const k = useT().machine3d;
  const focused = useIsFocused();
  // Empieza quieta: no distrae y casi no gasta batería.
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<PartId | null>(null);
  const [big, setBig] = useState(startBig);
  const look = useRef<Look>({ ...(startBig ? START : START_SMALL) });
  const from = useRef<Look>({ ...START });
  const redraw = useRef<() => void>(() => {});

  const lookFrom = (start: Look) => {
    look.current = { ...start };
    redraw.current();
  };
  const enlarge = () => {
    setBig(true);
    lookFrom(START);
  };
  const shrink = () => {
    setBig(false);
    setPlaying(false);
    setSelected(null);
    lookFrom(START_SMALL);
  };

  // De lado gira la máquina; hacia arriba o abajo se sigue moviendo la pantalla.
  const pan = usePanGesture({
    disableReanimated: true,
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: () => {
      from.current = { ...look.current };
    },
    onUpdate: (e) => {
      look.current.yaw = from.current.yaw - e.translationX * 0.01;
      look.current.pitch = clamp(from.current.pitch + e.translationY * 0.008, 0.02, 1.3);
      redraw.current();
    },
  });
  const pinch = usePinchGesture({
    disableReanimated: true,
    onActivate: () => {
      from.current = { ...look.current };
    },
    onUpdate: (e) => {
      look.current.zoom = clamp(from.current.zoom * e.scale, 0.8, 3);
      redraw.current();
    },
  });
  // Un giro rápido no cuenta como toque.
  const tap = useTapGesture({ disableReanimated: true, enabled: canShrink, maxDistance: 8, onActivate: shrink });
  const gestures = useSimultaneousGestures(pan, pinch, tap);

  const levelOf = (part: PartId) => settings.find((s) => s.name === PART_SETTING[part])?.level ?? null;
  const nameOf = (part: PartId) => {
    const level = levelOf(part);
    return level === null ? k.parts[part].name : k.withLevel(k.parts[part].name, level);
  };

  const whatOf = (part: PartId) => {
    const tip = machine.tips?.[part];
    return tip ? `${k.parts[part].what} ${k.tips[tip]}` : k.parts[part].what;
  };

  const controls = (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <SmallButton title={playing ? k.pause : k.play} onPress={() => setPlaying((p) => !p)} />
        <SmallButton title={k.reset} onPress={() => lookFrom(START)} />
        {canShrink ? <SmallButton title={k.shrink} onPress={shrink} /> : null}
        <SmallButton title={k.hide} onPress={onHide} />
      </View>
      <Txt variant="small" muted>
        {k.partsTitle}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {machine.parts.map((p) => (
          <Chip
            key={p}
            label={nameOf(p)}
            selected={selected === p}
            onPress={() => setSelected(selected === p ? null : p)}
          />
        ))}
      </View>
      <Txt variant="small" style={{ color: selected ? c.text : c.textFaint }}>
        {selected ? whatOf(selected) : k.note}
      </Txt>
    </>
  );

  return (
    <View style={{ gap: space.md }}>
      <GestureHandlerRootView
        style={{
          height: big ? HEIGHT : SMALL_HEIGHT,
          borderRadius: radius.md,
          overflow: 'hidden',
          backgroundColor: c.surfaceRaised,
        }}>
        <GestureDetector gesture={gestures} touchAction="pan-y">
          <View style={{ flex: 1 }} accessible accessibilityRole="image" accessibilityLabel={k.a11y}>
            {/* El dibujo no recibe toques: los maneja el gesto de arriba y así la pantalla se puede deslizar. */}
            <View style={{ flex: 1, pointerEvents: 'none' }}>
              <SafeScene
                fallback={
                  <Txt variant="small" muted style={{ padding: space.lg }}>
                    {k.failed}
                  </Txt>
                }>
                <Suspense fallback={null}>
                  <MachineScene
                    machine={machine}
                    lookRef={look}
                    redrawRef={redraw}
                    playing={playing && focused}
                    selected={selected}
                    background={c.surfaceRaised}
                    onDone={() => setPlaying(false)}
                  />
                </Suspense>
              </SafeScene>
            </View>
          </View>
        </GestureDetector>
        {big ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={k.enlarge}
            onPress={enlarge}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
            <View style={{ position: 'absolute', right: space.sm, bottom: space.sm }}>
              <Ionicons name="expand-outline" size={18} color={c.textMuted} />
            </View>
          </Pressable>
        )}
      </GestureHandlerRootView>
      {big ? controls : null}
    </View>
  );
}
