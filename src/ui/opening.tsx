// La animación al abrir la app: el logo rompe un vidrio. Va una vez por apertura, encima de todo; tocarla la salta.
import { getLinkingURL } from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Vibration, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { setOpened } from '@/ui/first-time';
import { APP_NAME, LogoFaces, Wordmark } from '@/ui/logo';
import { LOGO } from '@/ui/logo-shapes';
import { CRACKS, SHARDS, type Shard } from '@/ui/opening-shards';
import {
  BREAK,
  END,
  FLASH_TRACKS,
  GLASS_IN,
  HIT,
  LEAVE,
  LEVEL_TRACKS,
  LOGO_TRACKS,
  MS_PER_UNIT,
  NAME_IN,
  PHRASE_IN,
  SCENE,
  SHAKE_TRACKS,
  TRAIL_TRACKS,
  boxOf,
  flightAt,
  valueAt,
} from '@/ui/opening-timeline';
import { Txt } from '@/ui/primitives';

type Now = { now: SharedValue<number> };
const LOGO_SIZE = 140;

/** Al tocar un aviso se va directo a lo que dice, sin animación. */
const openedByLink = () => Platform.OS !== 'web' && getLinkingURL() !== null;

export function Opening() {
  const still = useReducedMotion();
  const [on, setOn] = useState(() => !still && !openedByLink());
  useEffect(() => {
    if (!on) setOpened();
  }, [on]);
  // Sin animación, la pantalla de arranque de Android la quita el navegador cuando la app está lista.
  return on ? <Scene onDone={() => setOn(false)} /> : null;
}

function Scene({ onDone }: { onDone: () => void }) {
  const c = useTheme();
  const t = useT();
  const { width, height } = useWindowDimensions();
  const now = useSharedValue(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach(clearTimeout);
  }, []);
  const start = () => {
    if (timers.current.length) return;
    SplashScreen.hide();
    now.set(withTiming(END, { duration: END * MS_PER_UNIT, easing: Easing.linear }));
    timers.current.push(
      setTimeout(() => Platform.OS !== 'web' && Vibration.vibrate(45), HIT * MS_PER_UNIT),
      setTimeout(onDone, END * MS_PER_UNIT),
    );
  };
  const leaving = useAnimatedStyle(() => ({ opacity: valueAt(LEAVE, now.get()) }));
  const shaking = useAnimatedStyle(() => ({
    transform: [{ translateX: valueAt(SHAKE_TRACKS.x, now.get()) }, { translateY: valueAt(SHAKE_TRACKS.y, now.get()) }],
  }));
  // El vidrio va de lado a lado; en una pantalla muy baja se achica para que quepa el logo.
  const scale = Math.min(width / SCENE.width, height / 700);
  return (
    <Animated.View onLayout={start} style={[StyleSheet.absoluteFill, { backgroundColor: c.background }, leaving]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.welcome.enter(APP_NAME)}
        onPress={onDone}
        style={{ flex: 1, overflow: 'hidden' }}>
        <View
          style={{
            position: 'absolute',
            left: (width - SCENE.width) / 2,
            top: (height - SCENE.height) / 2,
            ...SCENE,
            transform: [{ scale }],
          }}>
          <Animated.View style={[StyleSheet.absoluteFill, shaking]}>
            <MovingLogo now={now} />
            <Glass now={now} />
            {SHARDS.map((s) => (
              <Piece key={s[0]} shard={s} now={now} />
            ))}
            <Flash now={now} />
            <Name now={now} phrase={t.welcome.motto} />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function MovingLogo({ now }: Now) {
  const moving = useAnimatedStyle(() => ({
    opacity: valueAt(LOGO_TRACKS.opacity, now.get()),
    transform: [
      { translateY: valueAt(LOGO_TRACKS.y, now.get()) },
      { scaleX: valueAt(LOGO_TRACKS.scaleX, now.get()) },
      { scaleY: valueAt(LOGO_TRACKS.scaleY, now.get()) },
    ],
  }));
  const trail = useAnimatedStyle(() => ({
    opacity: valueAt(TRAIL_TRACKS.opacity, now.get()),
    transform: [{ scaleY: valueAt(TRAIL_TRACKS.scale, now.get()) }],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: 125, top: 282, width: LOGO_SIZE, height: LOGO_SIZE, transformOrigin: 'bottom' },
        moving,
      ]}>
      <Animated.View style={[{ position: 'absolute', left: 22, top: 70, transformOrigin: 'top' }, trail]}>
        <Svg width={96} height={300}>
          <Defs>
            <LinearGradient id="openingTrail" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor="#E8483F" stopOpacity={0} />
              <Stop offset={0.18} stopColor="#E8483F" stopOpacity={0.75} />
              <Stop offset={0.5} stopColor="#8F1919" stopOpacity={0.3} />
              <Stop offset={1} stopColor="#8F1919" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d="M0 0H96L59.5 300H36.5Z" fill="url(#openingTrail)" />
        </Svg>
      </Animated.View>
      {[2, 1, 0].map((level) => (
        <Level key={level} level={level} now={now} />
      ))}
    </Animated.View>
  );
}

function Level({ level, now }: Now & { level: number }) {
  const track = LEVEL_TRACKS[level];
  const late = useAnimatedStyle(() => ({
    transform: [{ translateY: (valueAt(track, now.get()) * LOGO_SIZE) / 100 }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, late]}>
      <Svg width={LOGO_SIZE} height={LOGO_SIZE} viewBox="0 0 100 100">
        <LogoFaces faces={LOGO[level]} id={`opening${level}`} />
      </Svg>
    </Animated.View>
  );
}

const GLASS = { x: -4, y: 477, width: 398, height: 76 };

function Glass({ now }: Now) {
  const c = useTheme();
  const line = c.tone('#FFFFFF');
  const whole = useAnimatedStyle(() => ({ opacity: now.get() < BREAK ? valueAt(GLASS_IN, now.get()) : 0 }));
  const cracked = useAnimatedStyle(() => ({ opacity: now.get() >= HIT && now.get() < BREAK ? 1 : 0 }));
  const { x, y, width, height } = GLASS;
  const place = { position: 'absolute', left: x, top: y } as const;
  return (
    <>
      <Animated.View style={[place, whole]}>
        <Svg width={width} height={height} viewBox={`${x} ${y} ${width} ${height}`}>
          <Defs>
            <LinearGradient id="openingGlass" x1={0} y1={0} x2={0} y2={1}>
              <Stop offset={0} stopColor={line} stopOpacity={0.26} />
              <Stop offset={0.5} stopColor={line} stopOpacity={0.09} />
              <Stop offset={1} stopColor={line} stopOpacity={0.15} />
            </LinearGradient>
          </Defs>
          <Rect x={-4} y={478} width={398} height={74} fill="url(#openingGlass)" />
          <Path
            d="M40 552L92 478H128L76 552ZM92 552L144 478H152L100 552ZM268 552L320 478H372L320 552Z"
            fill={c.light ? '#686868' : '#FFFFFF'}
            fillOpacity={0.09}
          />
          <Path d="M-4 478H394" stroke={line} strokeOpacity={0.7} strokeWidth={1.5} />
          <Path d="M-4 552H394" stroke={line} strokeOpacity={0.45} strokeWidth={1.5} />
        </Svg>
      </Animated.View>
      <Animated.View style={[place, cracked]}>
        <Svg width={width} height={height} viewBox={`${x} ${y} ${width} ${height}`}>
          <Path d={CRACKS} fill="none" stroke={line} strokeOpacity={0.8} />
        </Svg>
      </Animated.View>
    </>
  );
}

function Piece({ shard, now }: Now & { shard: Shard }) {
  const c = useTheme();
  const line = c.tone('#FFFFFF');
  const [d, fill, opacity, flight] = shard;
  const box = boxOf(d);
  const flying = useAnimatedStyle(() => {
    const f = flightAt(flight, now.get());
    return {
      opacity: f.opacity,
      transform: [{ translateX: f.x }, { translateY: f.y }, { rotate: `${f.rotate}deg` }, { scale: f.scale }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: box.x, top: box.y }, flying]}>
      <Svg width={box.width} height={box.height} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
        <Path
          d={d}
          fill={c.light && fill === '#FFFFFF' ? '#686868' : fill}
          fillOpacity={opacity}
          stroke={line}
          strokeOpacity={0.5}
          strokeWidth={0.8}
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}

function Flash({ now }: Now) {
  const c = useTheme();
  const shining = useAnimatedStyle(() => ({
    opacity: valueAt(FLASH_TRACKS.opacity, now.get()),
    transform: [{ scale: valueAt(FLASH_TRACKS.scale, now.get()) }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 75, top: 482 }, shining]}>
      <Svg width={240} height={140}>
        <Defs>
          <RadialGradient id="openingFlash">
            <Stop offset={0} stopColor={c.light ? '#E8483F' : '#FFFFFF'} />
            <Stop offset={0.3} stopColor="#FF8A80" stopOpacity={0.7} />
            <Stop offset={1} stopColor="#B32424" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={120} cy={70} rx={120} ry={70} fill="url(#openingFlash)" />
      </Svg>
    </Animated.View>
  );
}

function Name({ now, phrase }: Now & { phrase: string }) {
  const name = useAnimatedStyle(() => {
    const p = valueAt(NAME_IN, now.get());
    return { opacity: p, transform: [{ translateY: 34 * (1 - p) }] };
  });
  const below = useAnimatedStyle(() => {
    const p = valueAt(PHRASE_IN, now.get());
    return { opacity: p, transform: [{ translateY: 12 * (1 - p) }] };
  });
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 442, alignItems: 'center' }}>
      <Animated.View style={name}>
        <Wordmark size={50} />
      </Animated.View>
      <Animated.View style={[{ marginTop: 10 }, below]}>
        <Txt muted allowFontScaling={false} style={{ fontSize: 17, lineHeight: 22 }}>
          {phrase}
        </Txt>
      </Animated.View>
    </View>
  );
}
