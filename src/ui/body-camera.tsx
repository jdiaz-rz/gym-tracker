// La cámara de las fotos del cuerpo: una silueta para quedar siempre en el mismo lugar y tiempo para acomodarse.
// Siempre sobre negro, también con el tema claro. Va dentro de la pantalla, no en una ventana flotante.
import { Camera, type CameraType, CameraView } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { BackHandler, Linking, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import type { Pose } from '@/domain/body-log';
import { OUTLINE_VIEW, OUTLINES } from '@/domain/body-outline';
import { useT } from '@/i18n';
import { contentWidth, space } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { Icon, type IconName } from '@/ui/icon';
import { shrinkTaken } from '@/ui/photo-files';
import { Button, Txt } from '@/ui/primitives';
import type { PhotoLock } from '@/ui/use-photo-lock';

const AWAKE = 'camara';
const WHITE = '#FFFFFF';
const INK = '#0A0A0A';
const RAISED = '#2A2A2A';
const SOFT = '#C9C9C9';
const RED = '#B32424';

/** Segundos para acomodarse antes de la foto. */
const DELAYS = [0, 5, 10] as const;

export function BodyCamera({
  pose,
  hint,
  whilePicking,
  onTaken,
  onLibrary,
  onClose,
}: {
  pose: Pose;
  /** Qué tener en cuenta en esta foto. */
  hint: string;
  whilePicking: PhotoLock['whilePicking'];
  /** Recibe la foto ya achicada. */
  onTaken: (jpeg: string) => Promise<void>;
  onLibrary: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const k = t.bodyLog.shoot;
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  /** null: todavía no se sabe si hay permiso. */
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [facing, setFacing] = useState<CameraType>('front');
  const [guide, setGuide] = useState(true);
  const [delay, setDelay] = useState<(typeof DELAYS)[number]>(5);
  const [left, setLeft] = useState<number | null>(null);
  const [taking, setTaking] = useState(false);

  // El aviso del permiso tapa la app un momento: el candado no se debe cerrar por eso.
  const ask = () => whilePicking(() => Camera.requestCameraPermissionsAsync());
  const askFirst = useEffectEvent(ask);
  useEffect(() => {
    let alive = true;
    askFirst()
      .then((p) => alive && setAllowed(p.granted))
      .catch(() => alive && setAllowed(false));
    // Con el celular apoyado y nadie tocándolo, la pantalla se apagaría.
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    return () => {
      alive = false;
      deactivateKeepAwake(AWAKE).catch(() => {});
    };
  }, []);

  const allow = async () => {
    const p = await ask().catch(() => null);
    if (p?.granted) setAllowed(true);
    else if (p && !p.canAskAgain && Platform.OS !== 'web') await Linking.openSettings();
  };

  const take = async () => {
    setLeft(null);
    setProblem(null);
    setTaking(true);
    try {
      const photo = await camera.current?.takePictureAsync({ quality: 1 });
      if (photo) await onTaken(await shrinkTaken(photo));
    } catch {
      setProblem(k.failed);
    } finally {
      setTaking(false);
    }
  };

  const tick = useEffectEvent(() => {
    if (left === null) return;
    if (left > 1) setLeft(left - 1);
    else take();
  });
  useEffect(() => {
    if (left === null) return;
    const timer = setTimeout(tick, 1000);
    return () => clearTimeout(timer);
  }, [left]);

  // «Atrás» para la cuenta; sin cuenta, cierra la cámara y no la pantalla.
  const back = useEffectEvent(() => {
    if (left !== null) setLeft(null);
    else if (!taking) onClose();
    return true;
  });
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => back());
    return () => listener.remove();
  }, []);

  const press = () => {
    if (left !== null) setLeft(null);
    else if (delay) setLeft(delay);
    else take();
  };
  const usable = allowed === true && ready && !taking;
  const waiting = left !== null || taking;

  return (
    <View style={{ flex: 1, backgroundColor: '#141415' }}>
      <StatusBar style="light" />
      {allowed ? (
        <CameraView
          ref={camera}
          facing={facing}
          animateShutter={false}
          onCameraReady={() => {
            setReady(true);
            setProblem(null);
          }}
          onMountError={() => setProblem(k.noCamera)}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingTop: insets.top + 14,
          paddingHorizontal: 12,
          paddingBottom: space.sm,
        }}>
        <RoundButton icon="close" label={t.bodyLog.close} clear disabled={taking} onPress={onClose} />
        <Txt accessibilityRole="header" style={[{ flex: 1, textAlign: 'center', fontWeight: '600' }, SHADOW]}>
          {t.bodyLog.poses[pose]}
        </Txt>
        <RoundButton icon="profile" label={k.guide} on={guide} onPress={() => setGuide(!guide)} />
      </View>

      <View style={{ flex: 1, minHeight: 0, paddingBottom: space.md, justifyContent: 'center' }}>
        {allowed === false ? (
          <View style={[contentWidth, { padding: space.xl, gap: space.md }]}>
            <Txt variant="subheading" style={{ color: WHITE, textAlign: 'center' }}>
              {k.askTitle}
            </Txt>
            <Txt style={{ color: SOFT, textAlign: 'center' }}>{k.askHint}</Txt>
            <Button title={k.allow} onPress={allow} />
          </View>
        ) : guide ? (
          <Guide pose={pose} />
        ) : null}
      </View>

      <View
        style={{
          backgroundColor: 'rgba(10,10,10,0.86)',
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingTop: 18,
          paddingHorizontal: space.lg,
          paddingBottom: Math.max(30, insets.bottom + space.md),
        }}>
        <View style={contentWidth}>
          <Txt
            accessibilityLiveRegion="polite"
            textBreakStrategy="balanced"
            style={{ color: problem ? WHITE : SOFT, textAlign: 'center' }}>
            {problem ?? hint}
          </Txt>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6, marginTop: space.lg }}>
            {DELAYS.map((sec) => (
              <Pressable
                key={sec}
                accessibilityRole="radio"
                accessibilityState={{ checked: sec === delay, disabled: waiting }}
                disabled={waiting}
                onPress={() => setDelay(sec)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 46,
                  borderRadius: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: sec === delay ? WHITE : RAISED,
                  opacity: pressed ? 0.75 : 1,
                })}>
                <Txt style={{ color: sec === delay ? INK : WHITE, fontWeight: '600' }}>{k.delay(sec)}</Txt>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 }}>
            <RoundButton icon="gallery" label={t.bodyLog.library} size={54} disabled={waiting} onPress={onLibrary} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={left === null ? t.bodyLog.camera : k.stop(left)}
              accessibilityState={{ disabled: !usable, busy: taking }}
              disabled={!usable}
              onPress={press}
              style={({ pressed }) => ({
                width: 84,
                height: 84,
                borderRadius: 26,
                borderWidth: 5,
                borderColor: WHITE,
                backgroundColor: RED,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: usable ? (pressed ? 0.75 : 1) : 0.45,
              })}>
              {left !== null || delay ? (
                <Txt variant="number" style={{ color: WHITE }}>
                  {left ?? delay}
                </Txt>
              ) : null}
            </Pressable>
            <RoundButton
              icon="flip"
              label={k.flip}
              size={54}
              disabled={waiting || !allowed}
              onPress={() => setFacing(facing === 'front' ? 'back' : 'front')}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

/** Sobre una pared clara también se lee. */
const SHADOW = { color: WHITE, textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 6 } as const;

function Guide({ pose }: { pose: Pose }) {
  const { front, side } = OUTLINES[useFigureSex()];
  const { x, y, width, height } = OUTLINE_VIEW;
  const d = pose === 'lado' ? side : front;
  return (
    <View pointerEvents="none" style={{ flex: 1 }}>
      <Svg width="100%" height="100%" viewBox={`${x} ${y} ${width} ${height}`}>
        <Path d={d} fill={WHITE} fillOpacity={0.12} stroke={INK} strokeOpacity={0.45} strokeWidth={5} />
        <Path d={d} fill="none" stroke={WHITE} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

function RoundButton({
  icon,
  label,
  size = 48,
  on,
  clear,
  disabled,
  onPress,
}: {
  icon: IconName;
  label: string;
  size?: number;
  /** Solo en los que se prenden y se apagan. */
  on?: boolean;
  /** Sin fondo propio: solo una sombra, para que se vea sobre la imagen. */
  clear?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={on === undefined ? 'button' : 'switch'}
      accessibilityLabel={label}
      accessibilityState={{ disabled, checked: on }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size > 48 ? 16 : 15,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: on ? WHITE : clear ? 'rgba(10,10,10,0.35)' : RAISED,
        opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
      })}>
      <Icon name={icon} size={26} color={on ? INK : WHITE} mono />
    </Pressable>
  );
}
