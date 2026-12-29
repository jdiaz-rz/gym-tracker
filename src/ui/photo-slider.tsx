// Dos fotos del cuerpo una encima de la otra, con una división que se arrastra para comparar.
import { useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

import type { BodyPhoto as Photo } from '@/domain/body-log';
import { useT } from '@/i18n';
import { BodyPhoto } from '@/ui/body-photo';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

const KNOB = 48;
const STEP = 0.1;

export function PhotoSlider({
  first,
  second,
  dates,
}: {
  first: Photo;
  second: Photo;
  dates: readonly [string, string];
}) {
  const k = useT().bodyLog;
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState(0.5);
  const inside = (n: number) => Math.min(1, Math.max(0, n));
  const move = (x: number) => width > 0 && setAt(inside(x / width));
  // De lado mueve la división; hacia arriba o abajo desliza la página.
  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      'worklet';
      scheduleOnRN(move, e.x);
    },
  });
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      scheduleOnRN(move, e.x);
    },
  });
  const gesture = useExclusiveGestures(pan, tap);
  const x = at * width;
  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={`${k.slider}. ${dates[0]}, ${dates[1]}`}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(at * 100) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => setAt(inside(at + (e.nativeEvent.actionName === 'increment' ? STEP : -STEP)))}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ aspectRatio: 342 / 430, borderRadius: 16, overflow: 'hidden', cursor: 'pointer' }}>
        <BodyPhoto photo={second} fill />
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: x, overflow: 'hidden' }}>
          <View style={{ width, flex: 1 }}>
            <BodyPhoto photo={first} fill />
          </View>
        </View>
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: x - 1.5, top: 0, bottom: 0, width: 3, backgroundColor: '#FFFFFF' }}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: x - KNOB / 2,
            top: '50%',
            width: KNOB,
            height: KNOB,
            marginTop: -KNOB / 2,
            borderRadius: 15,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="slide" size={26} color="#0A0A0A" mono />
        </View>
        {dates.map((date, i) => (
          <View
            key={i}
            pointerEvents="none"
            style={{
              position: 'absolute',
              bottom: 10,
              [i ? 'right' : 'left']: 10,
              paddingVertical: 7,
              paddingHorizontal: 12,
              borderRadius: 11,
              backgroundColor: 'rgba(10,10,10,0.8)',
            }}>
            <Txt variant="small" style={{ fontWeight: '600', color: '#FFFFFF' }}>
              {date}
            </Txt>
          </View>
        ))}
      </View>
    </GestureDetector>
  );
}
