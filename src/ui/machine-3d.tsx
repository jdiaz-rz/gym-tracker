// "Ver en 3D": la máquina de una variante, para girarla con el dedo, ver su movimiento y ubicar cada ajuste.
// En la ficha sale completa; en la hoja de hoy, pequeña y sin botones hasta que se toca. Cada sitio se apaga aparte.
import { useFocusEffect, useIsFocused } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { lazy, useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';

import { useT } from '@/i18n';
import { workedBy } from '@/db/catalog-seed';
import type { MachineInfo } from '@/db/machine';
import { OPEN_3D_KEY, SHEET_3D_KEY } from '@/db/machine-3d';
import { getSetting, setSetting } from '@/db/settings';
import type { MachineSetting } from '@/domain/machine';
import { type Zone, ZONES } from '@/domain/figure-3d/skin';
import { type Machine3D, PART_SETTING, type PartId, gripOf, machine3D } from '@/domain/machine-3d';
import { space, useTheme } from '@/theme';
import { MachineCard } from '@/ui/machine-card';
import type { Target } from '@/ui/machine-scene';
import { Button, CARD_BLEED, IconButton, Txt, SmallButton } from '@/ui/primitives';
import { Chip } from '@/ui/segments';
import { useShowing } from '@/ui/pages';
import { closedBy3D } from '@/ui/guard-3d';
import { SafeScene } from '@/ui/safe-scene';
import type { Look } from '@/ui/scene-parts';
import { Icon } from '@/ui/icon';

// La parte pesada del 3D no se carga hasta que se muestra una máquina.
const MachineScene = lazy(() => import('@/ui/machine-scene'));

const HEIGHT = 268;
const SMALL_HEIGHT = 130;
const START: Look = { yaw: -0.65, pitch: 0.28, zoom: 1 };
/** Pequeña: un poco más lejos, para que la persona quepa de la cabeza a los pies. */
const START_SMALL: Look = { ...START, zoom: 0.98 };
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** En la hoja de hoy: la foto y los ajustes de la máquina con su 3D. En la ficha los junta `MachinePanel`. */
export function MachineBlock({
  variantId,
  like,
  isMachine,
}: {
  variantId: string;
  /** La variante de fábrica a la que se parece: de ahí sale el dibujo. */
  like: string;
  /** Una máquina, y no una barra o unas mancuernas: cambia cómo se la nombra. */
  isMachine: boolean;
}) {
  const [info, setInfo] = useState<MachineInfo | null>(null);
  const k = useT().session.sheet;
  const machine = machine3D(like);
  // Sin foto, el dibujo va primero y el renglón para ponerla queda debajo.
  const photoFirst = !info || info.photo !== null;
  return (
    <View style={{ gap: space.md, flexDirection: photoFirst ? 'column' : 'column-reverse' }}>
      <MachineCard variantId={variantId} isMachine={isMachine} onInfo={setInfo} />
      {machine && info ? (
        <View>
          {photoFirst ? null : (
            <Txt accessibilityRole="header" variant="heading" style={{ marginBottom: space.md }}>
              {isMachine ? k.machine : k.gear}
            </Txt>
          )}
          <View style={{ marginHorizontal: -CARD_BLEED }}>
            <View3D key={like} like={like} machine={machine} info={info} inSheet />
          </View>
        </View>
      ) : null}
    </View>
  );
}

type View3DProps = { like: string; machine: Machine3D; info: MachineInfo; inSheet: boolean };

export function View3D({ like, machine, info, inSheet }: View3DProps) {
  const db = useSQLiteContext();
  const k = useT().machine3d;
  const key = inSheet ? SHEET_3D_KEY : OPEN_3D_KEY;
  // Lo que dice Ajustes (null mientras carga) y lo que se tocó aquí.
  const [auto, setAuto] = useState<boolean | null>(null);
  const [open, setOpen] = useState<boolean | null>(null);
  const [why, setWhy] = useState<'hidden' | 'closedApp' | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      closedBy3D(db).then(async (closed) => {
        const on = (await getSetting(db, key)) !== '0';
        if (!alive) return;
        setAuto(on);
        if (closed && !on) setWhy((w) => w ?? 'closedApp');
      });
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
        like={like}
        machine={machine}
        settings={info.settings}
        canShrink={inSheet}
        startBig={!inSheet || open === true}
        onHide={() => {
          setOpen(false);
          if (!byItself) return;
          setAuto(false);
          setWhy('hidden');
          setSetting(db, key, '0');
        }}
      />
    );
  }
  return (
    <View>
      <Button
        kind="secondary"
        icon="cube"
        title={machine.person ? k.showPerson : k.show}
        onPress={() => setOpen(true)}
      />
      {why ? (
        <Txt variant="small" muted style={{ marginTop: space.sm }}>
          {k[why]}
        </Txt>
      ) : null}
    </View>
  );
}

function Viewer({
  like,
  machine,
  settings,
  canShrink,
  startBig,
  onHide,
}: {
  like: string;
  machine: Machine3D;
  settings: MachineSetting[];
  canShrink: boolean;
  startBig: boolean;
  onHide: () => void;
}) {
  const c = useTheme();
  const k = useT().machine3d;
  const showing = useShowing();
  const focused = useIsFocused() && showing;
  // En una página escondida no se arma hasta que la vean.
  const [seen, setSeen] = useState(showing);
  if (showing && !seen) setSeen(true);
  // Empieza quieta: no distrae y casi no gasta batería.
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<Target | null>(null);
  const worked = useMemo(() => workedBy(like), [like]);
  const [big, setBig] = useState(startBig);
  const yaw = machine.yaw ?? START.yaw;
  const look = useRef<Look>({ ...(startBig ? START : START_SMALL), yaw });
  const from = useRef<Look>({ ...START });
  const redraw = useRef<() => void>(() => {});

  const lookFrom = (start: Look) => {
    look.current = { ...start, yaw };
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

  // Pequeña no escucha gestos: en Android le quitarían el toque al botón de agrandar, que va encima y es transparente.
  // De lado gira la máquina; hacia arriba o abajo se sigue moviendo la pantalla.
  const pan = usePanGesture({
    disableReanimated: true,
    enabled: big,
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
    enabled: big,
    onActivate: () => {
      from.current = { ...look.current };
    },
    onUpdate: (e) => {
      look.current.zoom = clamp(from.current.zoom * e.scale, 0.8, 3);
      redraw.current();
    },
  });
  // Un giro rápido no cuenta como toque.
  const tap = useTapGesture({ disableReanimated: true, enabled: canShrink && big, maxDistance: 8, onActivate: shrink });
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

  const edge = canShrink ? space.md : space.lg;
  const { person } = machine;
  const cues = person?.cues ?? {};
  const grip = person ? gripOf(like, person) : null;
  const part = selected && 'part' in selected ? selected.part : null;
  const zone = selected && 'zone' in selected ? selected.zone : null;
  const zoneText = (z: Zone) => {
    const cue = cues[z];
    const how = z === 'manos' && grip ? k.grips[grip.grip][grip.oneHand ? 'one' : 'both'] : '';
    return [how, cue ? k.cues[cue] : ''].filter(Boolean).join(' ');
  };

  const zoneChips = (zones: readonly Zone[]) =>
    zones
      .filter((z) => cues[z] || (z === 'manos' && grip))
      .map((z) => (
        <Chip
          key={z}
          label={k.zones[z]}
          selected={zone === z}
          onPress={() => setSelected(zone === z ? null : { zone: z })}
        />
      ));

  const controls = (
    <>
      <Txt variant="small" muted>
        {k.partsTitle}
      </Txt>
      {/* En una sola fila que se desliza y llega hasta el borde del panel. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -edge, flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: edge, gap: space.sm }}>
        {/* Las manos van de primeras: es lo que más se pregunta y así se ven sin deslizar. */}
        {zoneChips(['manos'])}
        {machine.parts.map((p) => (
          <Chip
            key={p}
            label={nameOf(p)}
            selected={part === p}
            onPress={() => setSelected(part === p ? null : { part: p })}
          />
        ))}
        {zoneChips(ZONES.filter((z) => z !== 'manos'))}
      </ScrollView>
      <Txt variant="small" muted={!selected}>
        {zone === 'manos' && grip ? (
          <Txt variant="small" style={{ fontWeight: '600' }}>{`${k.grips[grip.grip].name}. `}</Txt>
        ) : null}
        {part
          ? whatOf(part)
          : zone
            ? zoneText(zone)
            : !person
              ? k.note
              : machine.moving.length
                ? k.noteRider
                : k.notePerson}
      </Txt>
    </>
  );

  return (
    <View style={{ gap: space.md }}>
      <View
        style={{
          borderRadius: 20,
          overflow: 'hidden',
          backgroundColor: c.surfaceRaised,
        }}>
        {/* El borde redondo va en el de afuera: en Android este no recorta. */}
        <GestureHandlerRootView style={{ height: big ? HEIGHT : SMALL_HEIGHT }}>
          <GestureDetector gesture={gestures} touchAction="pan-y">
            <View
              style={{ flex: 1 }}
              accessible
              accessibilityRole="image"
              accessibilityLabel={person ? k.a11yPerson : k.a11y}>
              {/* El dibujo no recibe toques: los maneja el gesto de arriba y así la pantalla se puede deslizar. */}
              <View style={{ flex: 1, pointerEvents: 'none' }}>
                {seen ? (
                  <SafeScene>
                    {(guard) => (
                      <MachineScene
                        machine={machine}
                        worked={worked}
                        lookRef={look}
                        redrawRef={redraw}
                        playing={playing && focused}
                        selected={selected}
                        background={c.surfaceRaised}
                        onDone={() => setPlaying(false)}
                        {...guard}
                      />
                    )}
                  </SafeScene>
                ) : null}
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
                <Icon name="expand" size={18} color={c.textMuted} />
              </View>
            </Pressable>
          )}
        </GestureHandlerRootView>
        {big ? (
          <View
            style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingRight: 8, paddingBottom: 8 }}>
            {machine.still ? null : (
              <SmallButton icon="play" title={playing ? k.pause : k.play} light onPress={() => setPlaying((p) => !p)} />
            )}
            <View style={{ flex: 1 }} />
            <IconButton icon="resetView" label={k.reset} onPress={() => lookFrom(START)} />
            {canShrink ? <IconButton icon="shrink" label={k.shrink} onPress={shrink} /> : null}
            <IconButton icon="hide" label={k.hide} onPress={onHide} />
          </View>
        ) : null}
      </View>
      {big ? controls : null}
    </View>
  );
}
