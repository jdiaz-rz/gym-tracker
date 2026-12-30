// Pantalla casi negra mientras se graba, para llevar el celular en el bolsillo sin apagarla: con el ahorro de batería, al
// apagarse se apagaría también el GPS. No responde a los toques; se sale dejando presionado el candado.
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';
import { BackHandler, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { durationText } from '@/domain/outings';
import type { RecorderState } from '@/gps/recorder';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { useHold } from '@/ui/hold-button';
import { Icon } from '@/ui/icon';
import { Amount } from '@/ui/amount';
import { Txt } from '@/ui/primitives';
import { ScreenBar } from '@/ui/screen-bar';
import { useLiveNumbers } from '@/ui/use-live-numbers';
import { tick } from '@/ui/vibrate';

const AWAKE = 'pantalla-negra';
/** Más que en «Terminar»: en el bolsillo algo puede quedar apoyado un momento. */
const HOLD_MS = 1500;
/** El texto se corre un poco cada minuto, para no dejar marca en la pantalla. */
const DRIFT = [0, 14, 28, 42, 28, 14];
const INK = '#8A8A8A';

export function DarkScreen({ recording, onLeave }: { recording: RecorderState; onLeave: () => void }) {
  const t = useT();
  const k = t.record;
  const insets = useSafeAreaInsets();
  const { sec, km, paused, signal } = useLiveNumbers(recording);
  const hold = useHold(HOLD_MS, '#3A0B0B', () => {
    tick(40);
    onLeave();
  });

  useEffect(() => {
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    // «Atrás» tampoco hace nada: el gesto se puede hacer solo contra la ropa.
    const back = Platform.OS === 'web' ? null : BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => {
      back?.remove();
      deactivateKeepAwake(AWAKE).catch(() => {});
    };
  }, []);

  const drift = DRIFT[Math.floor(sec / 60) % DRIFT.length];
  const state = paused ? k.paused : (signal ?? k.recording);
  return (
    <View style={{ flex: 1, backgroundColor: '#000000', paddingTop: insets.top, paddingBottom: insets.bottom + 40 }}>
      <ScreenBar hidden />
      <View
        accessible
        accessibilityLabel={`${k.dark.label}. ${state}. ${km} km. ${durationText(sec)}`}
        style={{ flex: 1, justifyContent: 'center', paddingHorizontal: space.xl, transform: [{ translateY: drift }] }}>
        <Txt style={{ textAlign: 'center', fontSize: 16, color: INK }}>{state}</Txt>
        <View style={{ marginTop: space.sm, alignItems: 'center' }}>
          <Amount text={`${km} km`} size={72} unitSize={24} color={INK} unitColor={INK} />
        </View>
        <Txt variant="number" style={{ marginTop: 10, textAlign: 'center', fontSize: 32, lineHeight: 38, color: INK }}>
          {durationText(sec)}
        </Txt>
      </View>
      <View style={{ alignItems: 'center', gap: space.md, paddingHorizontal: space.xl }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={k.dark.leave}
          {...hold.touch}
          style={{
            alignSelf: 'stretch',
            minHeight: 72,
            paddingHorizontal: space.lg,
            borderRadius: 22,
            borderWidth: 1.5,
            borderColor: '#3F3F3F',
            overflow: 'hidden',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: space.md,
          }}>
          {hold.fill}
          <Icon name="lock" size={26} color={INK} mono />
          <Txt style={{ flexShrink: 1, fontSize: 16, fontWeight: '600', color: INK }}>{k.dark.leave}</Txt>
        </Pressable>
        <Txt variant="small" style={{ maxWidth: 300, textAlign: 'center', color: INK }}>
          {k.dark.warn}
        </Txt>
      </View>
    </View>
  );
}
