// Los widgets de la pantalla de inicio del iPhone. Es una función que el iPhone guarda escrita y corre por su cuenta, sin
// la app: solo puede usar lo que recibe, lo que está adentro y las piezas de `@expo/ui`. Lo que dice ya viene armado.
import {
  Circle,
  HStack,
  Image,
  Link,
  ProgressView,
  RoundedRectangle,
  Spacer,
  Text,
  VStack,
  ZStack,
} from '@expo/ui/swift-ui';
import {
  background,
  clipped,
  containerBackground,
  cornerRadius,
  font,
  foregroundStyle,
  frame,
  kerning,
  labelsHidden,
  layoutPriority,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  opacity,
  padding,
  progressViewStyle,
  resizable,
  scaleEffect,
  strokeBorder,
  tint,
  widgetAccentedRenderingMode,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import type { WidgetEnvironment } from 'expo-widgets';
import type { ComponentProps } from 'react';

import type { Family, Node, Said, WidgetProps } from './pieces';

type Alignment = Pick<ComponentProps<typeof HStack>, 'alignment'> & Pick<ComponentProps<typeof VStack>, 'alignment'>;

export const widgetLayout = (props: WidgetProps, env: WidgetEnvironment) => {
  'widget';
  const { folder, faces }: Said = JSON.parse(props.said);
  const face = faces[env.widgetFamily as Family] ?? faces.systemSmall!;
  // Con los widgets de un solo color el iPhone cambia todos los colores por uno: solo queda lo transparente que es cada cosa.
  const mono = env.widgetRenderingMode === 'accented' || env.widgetRenderingMode === 'vibrant';
  const ground = mono ? 'mono' : face.red ? 'red' : env.colorScheme === 'light' ? 'light' : 'dark';
  const c = {
    dark: {
      back: '#141414',
      text: '#f2f2f2',
      soft: '#a3a3a3',
      wait: '#d9a441',
      dim: '#a3a3a3',
      go: '#761414',
      onGo: '#ffffff',
      button: '#2b2b2b',
      raised: '#262626',
      line: '#2a2a2a',
      edge: '#00000000',
      rim: '#3a3a3a',
      on: '#b32424',
      off: '#303030',
      clear: '#00000000',
    },
    light: {
      back: '#ffffff',
      text: '#0f0f0f',
      soft: '#585858',
      wait: '#8a5a00',
      dim: '#6b6b6b',
      go: '#761414',
      onGo: '#ffffff',
      button: '#ececec',
      raised: '#ececec',
      line: '#e4e4e4',
      edge: '#00000000',
      rim: '#e0e0e0',
      on: '#a31e1e',
      off: '#e0e0e0',
      clear: '#00000000',
    },
    red: {
      back: '#761414',
      text: '#ffffff',
      soft: '#f0d2d2',
      wait: '#ffffff',
      dim: '#ffffff',
      go: '#ffffff',
      onGo: '#761414',
      button: '#5a0e0e',
      raised: '#5a0e0e',
      line: '#8f3030',
      edge: '#00000000',
      rim: '#8f3030',
      on: '#ffffff',
      off: '#5a0e0e',
      clear: '#00000000',
    },
    mono: {
      back: '#00000000',
      text: '#ffffff',
      soft: '#ffffffb3',
      wait: '#ffffff',
      dim: '#ffffffb3',
      go: '#ffffff4d',
      onGo: '#ffffff',
      button: '#ffffff21',
      raised: '#ffffff21',
      line: '#ffffff33',
      edge: '#ffffff',
      rim: '#ffffff4d',
      on: '#ffffff',
      off: '#ffffff33',
      clear: '#00000000',
    },
  }[ground];
  const families = { title: 'FortkaTitulo', strong: 'FortkaFuerte', text: 'FortkaTexto' };

  type Modifier = ReturnType<typeof padding>;
  const dress = (n: Node, own: Modifier[] = []) => {
    const all = [...own];
    if (n.inset) all.push(padding(n.inset));
    if (n.h && n.w) all.push(frame({ width: n.w, height: n.h, alignment: n.at ?? 'center' }));
    else if (n.h) all.push(frame({ height: n.h }));
    else if (n.w) all.push(frame({ width: n.w, alignment: n.at ?? 'leading' }));
    if (n.wide && n.tall) all.push(frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: n.at ?? 'leading' }));
    else if (n.wide) all.push(frame({ maxWidth: Infinity, alignment: n.at ?? 'leading' }));
    else if (n.tall) all.push(frame({ maxHeight: Infinity, alignment: n.at ?? 'top' }));
    if (n.fill && n.is !== 'box') all.push(background(c[n.fill]), cornerRadius(n.round ?? 0));
    if (n.ring)
      all.push(
        strokeBorder({
          content: c[n.ring.tone],
          style: { lineWidth: n.ring.width },
          shape: 'roundedRectangle',
          cornerRadius: n.round ?? 0,
        }),
      );
    if (n.fade) all.push(opacity(n.fade));
    if (n.first) all.push(layoutPriority(1));
    if (n.pad) all.push(padding(n.pad));
    return all;
  };

  const draw = (n: Node, key: string): React.JSX.Element => {
    if (n.is === 'row')
      return (
        <HStack
          key={key}
          spacing={n.gap}
          alignment={(n.line ?? 'center') as Alignment['alignment']}
          modifiers={dress(n)}>
          {n.kids.map((k, i) => draw(k, String(i)))}
        </HStack>
      );
    if (n.is === 'col')
      return (
        <VStack
          key={key}
          spacing={n.gap}
          alignment={(n.line ?? 'leading') as Alignment['alignment']}
          modifiers={dress(n)}>
          {n.kids.map((k, i) => draw(k, String(i)))}
        </VStack>
      );
    if (n.is === 'link')
      return (
        <Link key={key} destination={n.url} modifiers={dress(n)}>
          {n.kids.map((k, i) => draw(k, String(i)))}
        </Link>
      );
    if (n.is === 'space') return <Spacer key={key} minLength={n.min} />;
    if (n.is === 'text')
      return (
        <Text
          key={key}
          modifiers={dress(n, [
            font({ family: families[n.font], size: n.size }),
            foregroundStyle(c[n.tone]),
            lineLimit(n.lines),
            minimumScaleFactor(0.75),
            multilineTextAlignment('leading'),
          ])}>
          {n.say}
        </Text>
      );
    if (n.is === 'clock')
      return (
        <Text
          key={key}
          timerInterval={{ lower: new Date(n.from), upper: new Date(n.to) }}
          countsDown={n.down}
          modifiers={dress(n, [
            font({ family: families.title, size: n.size }),
            monospacedDigit(),
            kerning(n.size * -0.02),
            foregroundStyle(c[n.tone]),
            lineLimit(1),
            minimumScaleFactor(0.6),
            multilineTextAlignment('leading'),
          ])}
        />
      );
    // El tiempo que esa barra trae debajo se recorta: ya está en grande.
    if (n.is === 'timebar')
      return (
        <ProgressView
          key={key}
          timerInterval={{ lower: new Date(n.from), upper: new Date(n.to) }}
          countsDown={false}
          modifiers={dress(n, [
            progressViewStyle('linear'),
            labelsHidden(),
            tint(c.on),
            foregroundStyle(c.clear),
            frame({ height: 4, alignment: 'top' }),
            clipped(),
            scaleEffect({ x: 1, y: n.thick / 4 }),
            frame({ height: n.thick }),
          ])}
        />
      );
    if (n.is === 'symbol')
      return (
        <Image
          key={key}
          systemName={n.name}
          modifiers={dress(n, [font({ size: n.size, weight: 'bold' }), foregroundStyle(c[n.tone])])}
        />
      );
    if (n.is === 'pic')
      return (
        <Image
          key={key}
          uiImage={folder + (n.pic.names[ground] ?? '')}
          modifiers={dress(n, [resizable(), widgetAccentedRenderingMode(mono ? 'desaturated' : 'fullColor')])}
        />
      );
    if (n.w && n.w === n.h && n.round === n.w / 2)
      return <Circle key={key} modifiers={dress(n, [foregroundStyle(c[n.fill ?? 'clear'])])} />;
    return (
      <RoundedRectangle
        key={key}
        cornerRadius={n.round ?? 0}
        modifiers={dress(n, [foregroundStyle(c[n.fill ?? 'clear'])])}
      />
    );
  };

  return (
    <ZStack
      alignment={face.back?.at ?? 'topLeading'}
      modifiers={[
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: face.back?.at ?? 'topLeading' }),
        containerBackground(c.back, 'widget'),
        widgetURL(face.url),
      ]}>
      {/* Mide 1 × 1 y se sale: si contara lo que mide, empujaría lo demás. */}
      {face.back && face.back.pic.names[ground] ? (
        <HStack modifiers={[frame({ width: 1, height: 1, alignment: face.back.at })]}>
          {draw({ is: 'pic', pic: face.back.pic, w: face.back.pic.w, h: face.back.pic.h }, 'back')}
        </HStack>
      ) : null}
      <VStack modifiers={[padding({ all: 16 })]}>{draw(face.body, 'body')}</VStack>
    </ZStack>
  );
};
