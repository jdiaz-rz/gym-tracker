// Foto de la máquina a pantalla completa: se acerca con dos dedos o doble toque y se mueve con un dedo.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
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
import { space, touch, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const MAX_ZOOM = 5;
const DOUBLE_TAP_ZOOM = 2.5;

export default function PhotoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [photo, setPhoto] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      const [info, v] = await Promise.all([getMachineInfo(db, id), getVariant(db, id)]);
      const found = v ? await getExercise(db, v.exerciseId) : null;
      if (!alive) return;
      setPhoto(info.photo);
      setNote([settingsSummary(info.settings, t), info.note].filter(Boolean).join('\n'));
      setTitle([found?.exercise.name, v?.name].filter(Boolean).join(' · '));
    })();
    return () => {
      alive = false;
    };
  }, [db, id, t]);

  // Zoom y desplazamiento actuales, y los que había al empezar cada gesto.
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  /** Que la foto no se salga de la pantalla al moverla. */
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
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000' }}>
      <GestureDetector gesture={gestures}>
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
      </GestureDetector>

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: insets.top + space.sm,
          left: space.md,
          right: space.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
        }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.session.machine.closePhoto}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={{
            width: touch,
            height: touch,
            borderRadius: touch / 2,
            backgroundColor: 'rgba(0,0,0,0.6)',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons name="close" size={26} color={c.text} />
        </Pressable>
        <Txt style={{ flex: 1, fontWeight: '700' }} numberOfLines={1}>
          {title}
        </Txt>
      </View>

      {note ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: space.md,
            right: space.md,
            bottom: insets.bottom + space.md,
            backgroundColor: 'rgba(0,0,0,0.7)',
            borderRadius: 12,
            padding: space.md,
          }}>
          <Txt>{note}</Txt>
        </View>
      ) : null}
    </GestureHandlerRootView>
  );
}
