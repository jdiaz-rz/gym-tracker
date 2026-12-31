// Foto de la máquina a pantalla completa: se acerca con dos dedos o doble toque y se mueve con un dedo.
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { getExercise, getVariant } from '@/db/catalog';
import { getMachineInfo } from '@/db/machine';
import { settingsSummary } from '@/domain/machine';
import { ZoneContext, space } from '@/theme';
import { IconButton, Txt } from '@/ui/primitives';
import { ScreenBar } from '@/ui/screen-bar';
import { useFail } from '@/ui/use-fail';

const MAX_ZOOM = 5;
const DOUBLE_TAP_ZOOM = 2.5;

export default function PhotoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const t = useT();
  const insets = useSafeAreaInsets();
  // El sitio de la foto entre el título y la nota: de ahí no se sale al moverla.
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [photo, setPhoto] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');

  const fail = useFail();
  useEffect(() => {
    let alive = true;
    (async () => {
      const [info, v] = await Promise.all([getMachineInfo(db, id), getVariant(db, id)]);
      const found = v ? await getExercise(db, v.exerciseId) : null;
      if (!alive) return;
      setPhoto(info.photo);
      setNote([settingsSummary(info.settings, t), info.note].filter(Boolean).join('\n'));
      setTitle([found?.exercise.name, v?.name].filter(Boolean).join(', '));
    })().catch(fail);
    return () => {
      alive = false;
    };
  }, [db, id, t, fail]);

  // Zoom y desplazamiento actuales, y los que había al empezar cada gesto.
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  /** Que la foto no se salga de su sitio al moverla. */
  const clamp = (v: number, s: number, size: number) => {
    'worklet';
    const max = ((s - 1) * size) / 2;
    return Math.min(max, Math.max(-max, v));
  };

  const pinch = usePinchGesture({
    onBegin: () => {
      'worklet';
      startScale.value = scale.value;
    },
    onUpdate: (e) => {
      'worklet';
      scale.value = Math.min(MAX_ZOOM, Math.max(1, startScale.value * e.scale));
      x.value = clamp(x.value, scale.value, width);
      y.value = clamp(y.value, scale.value, height);
    },
  });
  const pan = usePanGesture({
    onBegin: () => {
      'worklet';
      startX.value = x.value;
      startY.value = y.value;
    },
    onUpdate: (e) => {
      'worklet';
      x.value = clamp(startX.value + e.translationX, scale.value, width);
      y.value = clamp(startY.value + e.translationY, scale.value, height);
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      const zoomed = scale.value > 1.05;
      scale.value = withTiming(zoomed ? 1 : DOUBLE_TAP_ZOOM);
      x.value = withTiming(0);
      y.value = withTiming(0);
    },
  });
  const gestures = useSimultaneousGestures(pinch, pan, doubleTap);

  const imageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    // Sobre negro también en el tema claro.
    <ZoneContext value="red">
      <ScreenBar style="light" />
      <GestureHandlerRootView
        style={{ flex: 1, backgroundColor: '#000', paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View
          style={{
            paddingVertical: space.lg,
            paddingHorizontal: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}>
          <IconButton
            icon="close"
            size={26}
            label={t.session.machine.closePhoto}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
          <Txt variant="subheading" style={{ flex: 1 }} numberOfLines={2}>
            {title}
          </Txt>
        </View>

        <GestureDetector gesture={gestures}>
          <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
            <Animated.View style={[{ flex: 1 }, imageStyle]}>
              {photo ? (
                <Image
                  source={{ uri: photo }}
                  style={{ flex: 1 }}
                  contentFit="contain"
                  accessibilityLabel={t.session.machine.photoOf(title)}
                />
              ) : null}
            </Animated.View>
          </View>
        </GestureDetector>

        {note ? (
          <ScrollView
            style={{ flexGrow: 0, maxHeight: '30%' }}
            contentContainerStyle={{ padding: space.xl, paddingBottom: space.xxl }}>
            <Txt variant="subheading" style={{ fontWeight: '400' }}>
              {note}
            </Txt>
          </ScrollView>
        ) : null}
      </GestureHandlerRootView>
    </ZoneContext>
  );
}
