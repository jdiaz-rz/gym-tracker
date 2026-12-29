// Pantalla casi negra mientras se graba, para llevar el celular en el bolsillo sin apagarla: con el ahorro de batería, al
// apagarse se apagaría también el GPS. No responde a los toques; se sale dejando presionado el candado.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { durationText } from '@/domain/outings';
import type { RecorderState } from '@/gps/recorder';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';
import { useLiveNumbers } from '@/ui/use-live-numbers';
import { tick } from '@/ui/vibrate';

const AWAKE = 'pantalla-negra';
/** Más que en «Terminar»: en el bolsillo algo puede quedar apoyado un momento. */
const HOLD_MS = 1500;
/** El texto se corre un poco cada minuto, para no dejar marca en la pantalla. */
const DRIFT = [0, 14, 28, 42, 28, 14];
const INK = '#5C5C5C';
const FAINT = '#454545';

export function DarkScreen({ recording, onLeave }: { recording: RecorderState; onLeave: () => void }) {
  const t = useT();
  const k = t.record;
  const insets = useSafeAreaInsets();
  const { sec, km, paused, signal } = useLiveNumbers(recording);
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  useEffect(() => {
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    // «Atrás» tampoco hace nada: el gesto se puede hacer solo contra la ropa.
    const back = Platform.OS === 'web' ? null : BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      back?.remove();
      deactivateKeepAwake(AWAKE).catch(() => {});
    };
  }, []);

  const drift = DRIFT[Math.floor(sec / 60) % DRIFT.length];
  const state = paused ? k.paused : (signal ?? k.recording);
  return (
    <View style={{ flex: 1, backgroundColor: '#000000', paddingTop: insets.top, paddingBottom: insets.bottom + 40 }}>
      <StatusBar hidden />
      <View
        accessible
        accessibilityLabel={`${k.dark.label}. ${state}. ${km} km. ${durationText(sec)}`}
        style={{ flex: 1, justifyContent: 'center', paddingHorizontal: space.xl, transform: [{ translateY: drift }] }}>
        <Txt style={{ textAlign: 'center', color: INK }}>{state}</Txt>
        <Txt variant="number" style={{ textAlign: 'center', fontSize: 44, lineHeight: 54, color: INK }}>
          {km} km
        </Txt>
        <Txt style={{ textAlign: 'center', color: INK }}>{durationText(sec)}</Txt>
      </View>
      <View style={{ alignItems: 'center', gap: space.md, paddingHorizontal: space.xl }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={k.dark.leave}
          // Con el lector de pantalla basta con activarlo.
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={onLeave}
          onPressIn={() => {
            setHolding(true);
            timer.current = setTimeout(() => {
              tick(40);
              onLeave();
            }, HOLD_MS);
          }}
          onPressOut={stop}
          style={{
            width: 76,
            height: 76,
            borderRadius: 38,
            borderWidth: 1.5,
            borderColor: holding ? '#A0A0A0' : FAINT,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="lock" size={30} color={holding ? '#A0A0A0' : INK} mono />
        </Pressable>
        <Txt variant="small" style={{ textAlign: 'center', color: INK }}>
          {k.dark.leave}
        </Txt>
        <Txt variant="small" style={{ textAlign: 'center', color: INK }}>
          {k.dark.warn}
        </Txt>
      </View>
    </View>
  );
}
