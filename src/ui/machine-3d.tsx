// "Ver en 3D": la máquina de una variante, para girarla con el dedo, ver su movimiento y ubicar cada ajuste.
// En la ficha se abre sola (se puede apagar aquí o en Ajustes); en la hoja de hoy, solo al tocar el botón.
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
} from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';

import { useT } from '@/i18n';
import { getMachineInfo } from '@/db/machine';
import { getSetting, setSetting } from '@/db/settings';
import type { MachineSetting } from '@/domain/machine';
import { type Machine3D, PART_SETTING, type PartId, machine3D } from '@/domain/machine-3d';
import { radius, space, touch, useTheme } from '@/theme';
import type { Look } from '@/ui/machine-scene';
import { Chip, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';

// La parte pesada del 3D no se carga hasta que se muestra una máquina.
const MachineScene = lazy(() => import('@/ui/machine-scene'));

export const OPEN_3D_KEY = 'machine_3d_open';

const HEIGHT = 260;
const START: Look = { yaw: -0.65, pitch: 0.28, zoom: 1 };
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

export function MachineView3D({ variantId, inSheet = false }: { variantId: string; inSheet?: boolean }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const k = useT().machine3d;
  const machine = machine3D(variantId);
  // Lo que dice Ajustes (null mientras carga) y lo que se tocó aquí.
  const [auto, setAuto] = useState<boolean | null>(null);
  const [open, setOpen] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getSetting(db, OPEN_3D_KEY).then((v) => alive && setAuto(v !== '0'));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  if (!machine || auto === null) return null;

  if (open ?? (auto && !inSheet)) {
    return (
      <Viewer
        machine={machine}
        variantId={variantId}
        onHide={() => {
          setOpen(false);
          if (inSheet) return;
          setAuto(false);
          setSetting(db, OPEN_3D_KEY, '0');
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
      {open === false && !inSheet ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {k.hidden}
        </Txt>
      ) : null}
    </View>
  );
}

function Viewer({ machine, variantId, onHide }: { machine: Machine3D; variantId: string; onHide: () => void }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const k = useT().machine3d;
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [playing, setPlaying] = useState(!still);
  const [selected, setSelected] = useState<PartId | null>(null);
  const [settings, setSettings] = useState<MachineSetting[]>([]);
  const look = useRef<Look>({ ...START });
  const from = useRef<Look>({ ...START });
  const redraw = useRef<() => void>(() => {});

  const readSettings = useCallback(() => {
    getMachineInfo(db, variantId).then((i) => setSettings(i.settings));
  }, [db, variantId]);
  useFocusEffect(readSettings);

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
  const gestures = useSimultaneousGestures(pan, pinch);

  const levelOf = (part: PartId) => settings.find((s) => s.name === PART_SETTING[part])?.level ?? null;
  const nameOf = (part: PartId) => {
    const level = levelOf(part);
    return level === null ? k.parts[part].name : k.withLevel(k.parts[part].name, level);
  };

  return (
    <View style={{ gap: space.md }}>
      <GestureHandlerRootView
        style={{ height: HEIGHT, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.surfaceRaised }}>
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
      </GestureHandlerRootView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <SmallButton title={playing ? k.pause : k.play} onPress={() => setPlaying((p) => !p)} />
        <SmallButton
          title={k.reset}
          onPress={() => {
            look.current = { ...START };
            redraw.current();
          }}
        />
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
            onPress={() => {
              // El número pudo cambiar en los ajustes de esta misma pantalla.
              readSettings();
              setSelected(selected === p ? null : p);
            }}
          />
        ))}
      </View>
      <Txt variant="small" style={{ color: selected ? c.text : c.textFaint }}>
        {selected ? k.parts[selected].what : k.note}
      </Txt>
    </View>
  );
}
