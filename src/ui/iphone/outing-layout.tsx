// La salida que se está grabando, en la pantalla bloqueada y en la isla del iPhone. Como en `rest-layout.tsx`, solo puede
// usar lo que recibe, lo que está adentro y las piezas de `@expo/ui`. El tiempo avanza solo; lo demás llega de la app.
import { Circle, HStack, Image, ProgressView, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  clipped,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  kerning,
  labelsHidden,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  opacity,
  padding,
  progressViewStyle,
  resizable,
  scaleEffect,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import type { LiveActivityEnvironment } from 'expo-widgets';

export type OutingProps = {
  /** «Grabando», o «En pausa» y, donde cabe, «En pausa hace». */
  label: string;
  pausedFor: string;
  /** Desde cuándo está en pausa; null, grabando. */
  pausedAt: number | null;
  km: string;
  unit: string;
  /** Desde cuándo contaría sin las pausas; en pausa va escrito en `clock`. */
  start: number;
  clock: string;
  time: string;
  /** El ritmo y lo que falta, cada uno con lo que es. */
  figures: { n: string; unit: string }[];
  /** Cuánto va de lo de hoy, de 0 a 1; null, sin plan. */
  part: number | null;
  app: string;
  folder: string;
  icon: Record<'dark' | 'light' | 'island', string>;
  mark: Record<'dark' | 'light', string>;
};

export const outingLayout = (p: OutingProps, env: LiveActivityEnvironment) => {
  'widget';
  const paused = p.pausedAt !== null;
  const ground = env.colorScheme === 'light' ? 'light' : 'dark';
  const c = {
    dark: { back: '#141414', text: '#f2f2f2', dim: '#8f8f8f', soft: '#a3a3a3', red: '#b32424', wait: '#d9a441' },
    light: { back: '#ffffff', text: '#0f0f0f', dim: '#6b6b6b', soft: '#585858', red: '#a31e1e', wait: '#8a5a00' },
    island: { back: '#000000', text: '#ffffff', dim: '#a3a3a3', soft: '#a3a3a3', red: '#e0413c', wait: '#e0ac4a' },
  };
  type Tones = typeof c.dark;

  const picture = (name: string, size: number) => (
    <Image uiImage={p.folder + name} modifiers={[resizable(), frame({ width: size, height: size })]} />
  );
  const pause = (size: number, color: string) => (
    <Image systemName="pause.fill" modifiers={[font({ size }), foregroundStyle(color)]} />
  );
  const words = (text: string, family: string, size: number, color: string) => (
    <Text
      modifiers={[
        font({ family, size }),
        foregroundStyle(color),
        lineLimit(1),
        minimumScaleFactor(0.8),
        fixedSize({ horizontal: false, vertical: true }),
      ]}>
      {text}
    </Text>
  );
  const since = (from: number, family: string, size: number, color: string, right = false) => (
    <Text
      timerInterval={{ lower: new Date(from), upper: new Date(from + 86400000) }}
      countsDown={false}
      modifiers={[
        font({ family, size }),
        monospacedDigit(),
        foregroundStyle(color),
        lineLimit(1),
        minimumScaleFactor(0.8),
        multilineTextAlignment(right ? 'trailing' : 'leading'),
        fixedSize({ horizontal: false, vertical: true }),
      ]}
    />
  );
  const distance = (size: number, tones: Tones) => (
    <HStack alignment="lastTextBaseline" spacing={4} modifiers={[frame({ height: size })]}>
      <Text
        modifiers={[
          font({ family: 'FortkaTitulo', size }),
          monospacedDigit(),
          kerning(size * -0.02),
          foregroundStyle(paused ? tones.dim : tones.text),
          lineLimit(1),
          fixedSize(),
        ]}>
        {p.km}
      </Text>
      {words(p.unit, 'FortkaTitulo', size * 0.42, paused ? tones.dim : tones.text)}
    </HStack>
  );
  // Las columnas miden lo mismo: así los números no se corren mientras cambian.
  const column = (key: string, number: ReturnType<typeof words>, unit: string, tones: Tones) => (
    <VStack key={key} alignment="leading" spacing={3} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
      {number}
      {words(unit, 'FortkaTexto', 13, tones.soft)}
    </VStack>
  );
  const figures = (size: number, tones: Tones) => {
    const color = paused ? tones.dim : tones.text;
    return (
      <HStack spacing={10}>
        {column(
          'tiempo',
          paused ? words(p.clock, 'FortkaTitulo', size, color) : since(p.start, 'FortkaTitulo', size, color),
          p.time,
          tones,
        )}
        {p.figures.map((f, i) => column(String(i), words(f.n, 'FortkaTitulo', size, color), f.unit, tones))}
        {p.figures.length < 2 ? <Spacer minLength={0} /> : null}
      </HStack>
    );
  };
  const bar = (color: string, dull = '#6a6a6a') =>
    p.part === null ? null : (
      <ProgressView
        value={p.part}
        modifiers={[
          progressViewStyle('linear'),
          labelsHidden(),
          tint(paused ? dull : color),
          frame({ height: 4, alignment: 'top' }),
          clipped(),
          scaleEffect({ x: 1, y: 1.25 }),
          frame({ height: 5 }),
          padding({ top: 8 }),
        ]}
      />
    );
  const dot = (color: string) => <Circle modifiers={[foregroundStyle(color), frame({ width: 9, height: 9 })]} />;

  const card = c[ground];
  const island = c.island;
  return {
    banner: (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ all: 14 }), activityBackgroundTint(card.back)]}>
        <HStack spacing={8}>
          {paused ? pause(12, card.wait) : dot(card.red)}
          {paused ? (
            <HStack spacing={4}>
              {words(p.pausedFor, 'FortkaFuerte', 14, card.wait)}
              {since(p.pausedAt!, 'FortkaFuerte', 14, card.wait)}
            </HStack>
          ) : (
            words(p.label, 'FortkaFuerte', 14, card.text)
          )}
          <Spacer />
          <HStack spacing={6}>
            {picture(p.mark[ground], 14)}
            {words(p.app, 'FortkaTexto', 13, card.soft)}
          </HStack>
        </HStack>
        <HStack alignment="bottom" spacing={12} modifiers={[padding({ top: 3 })]}>
          {distance(44, card)}
          <Spacer minLength={0} />
          <HStack modifiers={[opacity(paused ? 0.5 : 1)]}>{picture(p.icon[ground], 42)}</HStack>
        </HStack>
        <HStack modifiers={[padding({ top: 7 })]}>{figures(19, card)}</HStack>
        {bar(card.red, ground === 'light' ? '#8f8f8f' : '#6a6a6a')}
      </VStack>
    ),
    compactLeading: paused ? pause(15, island.wait) : picture(p.icon.island, 25),
    compactTrailing: words(p.km, 'FortkaFuerte', 15, paused ? island.wait : '#ff8078'),
    minimal: (
      <ZStack>
        <ProgressView
          value={p.part ?? 0}
          modifiers={[
            progressViewStyle('circular'),
            labelsHidden(),
            tint(paused ? island.wait : island.red),
            frame({ width: 32, height: 32 }),
          ]}
        />
        {paused ? pause(13, island.wait) : picture(p.icon.island, 20)}
      </ZStack>
    ),
    expandedLeading: (
      <HStack spacing={7} modifiers={[padding({ leading: 4 })]}>
        {paused ? pause(13, island.wait) : dot(island.red)}
        {words(p.label, 'FortkaFuerte', 14, paused ? island.wait : island.text)}
      </HStack>
    ),
    expandedTrailing: (
      <HStack modifiers={[padding({ trailing: 4 })]}>
        {paused ? since(p.pausedAt!, 'FortkaFuerte', 14, island.wait, true) : picture(p.icon.island, 25)}
      </HStack>
    ),
    expandedBottom: (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ horizontal: 4 })]}>
        {distance(40, island)}
        <HStack modifiers={[padding({ top: 6 })]}>{figures(18, island)}</HStack>
        {bar(island.red)}
      </VStack>
    ),
  };
};
