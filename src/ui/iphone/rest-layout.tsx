// El descanso en la pantalla bloqueada y en la isla del iPhone. Es una función que el iPhone guarda escrita y corre por su
// cuenta, sin la app: solo puede usar lo que recibe, lo que está adentro y las piezas de `@expo/ui`.
import { Circle, HStack, Image, ProgressView, RoundedRectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  clipped,
  fixedSize,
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
  padding,
  progressViewStyle,
  resizable,
  scaleEffect,
  strokeBorder,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import type { LiveActivityEnvironment } from 'expo-widgets';

import type { Ground } from './art';

export type RestProps = {
  /** Cuándo empezó y cuándo se acaba. */
  from: number;
  to: number;
  label: string;
  /** Al acabarse: «Te toca», «Se acabó\nel descanso» y, en la isla, «¡Ya!». */
  over: string;
  title: string;
  now: string;
  /** El ejercicio que sigue y «Serie 3 de 3», o que ya no queda nada. */
  name: string;
  set: string;
  /** Las series hechas y las que van. En 0, no se muestran. */
  done: number;
  of: number;
  app: string;
  /** Dónde están los dibujos y cómo se llaman. */
  folder: string;
  icon: Record<Ground, string>;
  mark: Record<'dark' | 'light' | 'red', string>;
  bust: Record<Ground, string> | null;
};

export const restLayout = (p: RestProps, env: LiveActivityEnvironment) => {
  'widget';
  const over = !!env.isStale;
  const ground = over ? 'red' : env.colorScheme === 'light' ? 'light' : 'dark';
  const c = {
    dark: { back: '#141414', text: '#f2f2f2', soft: '#a3a3a3', on: '#b32424', off: '#303030' },
    light: { back: '#ffffff', text: '#0f0f0f', soft: '#585858', on: '#b32424', off: '#e0e0e0' },
    red: { back: '#761414', text: '#ffffff', soft: '#f0d2d2', on: '#ffffff', off: '#a34444' },
    island: { back: '#000000', text: '#ffffff', soft: '#a3a3a3', on: '#e0413c', off: '#333333' },
  };
  const range = { lower: new Date(p.from), upper: new Date(p.to) };
  const clear = '#00000000';

  const picture = (name: string, width: number, height = width) => (
    <Image uiImage={p.folder + name} modifiers={[resizable(), frame({ width, height })]} />
  );
  const words = (text: string, family: string, size: number, color: string, lines = 1) => (
    <Text
      modifiers={[
        font({ family, size }),
        foregroundStyle(color),
        lineLimit(lines),
        multilineTextAlignment('leading'),
        fixedSize({ horizontal: false, vertical: true }),
      ]}>
      {text}
    </Text>
  );
  const clock = (size: number, color: string) => (
    <Text
      timerInterval={range}
      countsDown
      modifiers={[
        font({ family: 'FortkaTitulo', size }),
        monospacedDigit(),
        kerning(size * -0.02),
        foregroundStyle(color),
        lineLimit(1),
        multilineTextAlignment('leading'),
        fixedSize({ horizontal: false, vertical: true }),
        frame({ height: size }),
      ]}
    />
  );
  // El tiempo que esa barra trae debajo se recorta: ya está en grande.
  const bar = (
    <ProgressView
      timerInterval={range}
      countsDown
      modifiers={[
        progressViewStyle('linear'),
        labelsHidden(),
        tint(c[ground].on),
        foregroundStyle(clear),
        frame({ height: 4, alignment: 'top' }),
        clipped(),
        scaleEffect({ x: 1, y: 1.5 }),
        frame({ height: 6 }),
      ]}
    />
  );
  const marks = (width: number, height: number, { on, off, text }: { on: string; off: string; text: string }) =>
    p.of ? (
      <HStack spacing={4}>
        {Array.from({ length: p.of }, (_, i) => (
          <RoundedRectangle
            key={String(i)}
            cornerRadius={2}
            modifiers={[
              foregroundStyle(i < p.done ? on : i === p.done ? clear : off),
              frame({ width, height }),
              ...(i === p.done
                ? [strokeBorder({ color: text, style: { lineWidth: 1.5 }, shape: 'roundedRectangle', cornerRadius: 2 })]
                : []),
            ]}
          />
        ))}
      </HStack>
    ) : null;

  const card = c[ground];
  const island = c.island;
  return {
    banner: (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ all: 14 }), activityBackgroundTint(card.back)]}>
        <HStack spacing={8}>
          {picture(p.icon[ground], 20)}
          {words(over ? p.over : p.label, 'FortkaTexto', 14, card.soft)}
          <Spacer />
          <HStack spacing={6}>
            {picture(p.mark[ground], 14)}
            {words(p.app, 'FortkaTexto', 13, card.soft)}
          </HStack>
        </HStack>
        <HStack alignment="bottom" spacing={12} modifiers={[padding({ top: over ? 6 : 2 })]}>
          {over ? words(p.title, 'FortkaTitulo', 25, card.text, 2) : clock(52, card.text)}
          <Spacer minLength={0} />
          {p.bust ? picture(p.bust[ground], 52, 60.4) : null}
        </HStack>
        <HStack spacing={12} modifiers={[padding({ top: 9 })]}>
          {words(p.name, 'FortkaFuerte', 17, card.text)}
          <Spacer minLength={0} />
          <HStack spacing={9} modifiers={[layoutPriority(1)]}>
            {marks(14, 7, card)}
            {p.set ? words(p.set, 'FortkaTexto', 14, card.soft) : null}
          </HStack>
        </HStack>
        {over ? null : <HStack modifiers={[padding({ top: 9 })]}>{bar}</HStack>}
      </VStack>
    ),
    compactLeading: picture(p.icon.island, 24),
    compactTrailing: over ? (
      words(p.now, 'FortkaFuerte', 15, '#ff8078')
    ) : (
      <Text
        timerInterval={range}
        countsDown
        modifiers={[
          font({ family: 'FortkaFuerte', size: 15 }),
          monospacedDigit(),
          foregroundStyle('#ff8078'),
          lineLimit(1),
          minimumScaleFactor(0.8),
          multilineTextAlignment('trailing'),
          frame({ width: p.to - p.from >= 600000 ? 48 : 38 }),
        ]}
      />
    ),
    minimal: over ? (
      <ZStack>
        <Circle modifiers={[foregroundStyle('#b32424'), frame({ width: 30, height: 30 })]} />
        {picture(p.icon.red, 18)}
      </ZStack>
    ) : (
      <ZStack>
        <ProgressView
          timerInterval={range}
          countsDown
          modifiers={[
            progressViewStyle('circular'),
            labelsHidden(),
            tint(island.on),
            foregroundStyle(clear),
            frame({ width: 28, height: 28 }),
          ]}
        />
        {picture(p.icon.island, 15)}
      </ZStack>
    ),
    expandedLeading: (
      <HStack spacing={7} modifiers={[padding({ leading: 4 })]}>
        {picture(p.icon.island, 22)}
        {words(over ? p.over : p.label, 'FortkaTexto', 14, island.soft)}
      </HStack>
    ),
    expandedTrailing: <HStack modifiers={[padding({ trailing: 4, top: 8 })]}>{marks(12, 6, island)}</HStack>,
    expandedBottom: (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ horizontal: 4 })]}>
        <HStack spacing={12}>
          {over ? words(p.title, 'FortkaTitulo', 23, island.text, 2) : clock(50, island.text)}
          <Spacer minLength={0} />
          {over ? null : (
            <VStack alignment="leading" spacing={2} modifiers={[frame({ width: 112, alignment: 'leading' })]}>
              {words(p.name, 'FortkaFuerte', 16, island.text, 2)}
              {p.set ? words(p.set, 'FortkaTexto', 14, island.soft) : null}
            </VStack>
          )}
          {p.bust ? picture(p.bust.island, 48, 55.8) : null}
        </HStack>
        {over ? (
          <HStack spacing={12} modifiers={[padding({ top: 8 })]}>
            {words(p.name, 'FortkaFuerte', 16, island.text)}
            <Spacer minLength={0} />
            {p.set ? words(p.set, 'FortkaTexto', 14, island.soft) : null}
          </HStack>
        ) : (
          <HStack modifiers={[padding({ top: 10 })]}>{bar}</HStack>
        )}
      </VStack>
    ),
  };
};
