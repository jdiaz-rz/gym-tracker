// El descanso en la pantalla bloqueada y en la isla del iPhone. Es una función que el iPhone guarda escrita y corre por su
// cuenta, sin la app: solo puede usar lo que recibe, lo que está adentro y las piezas de `@expo/ui`.
import {
  Button,
  Circle,
  HStack,
  Image,
  ProgressView,
  RoundedRectangle,
  Spacer,
  Text,
  VStack,
  ZStack,
} from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  background,
  buttonStyle,
  clipped,
  cornerRadius,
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

type Grounds = Exclude<Ground, 'mono'>;

export type RestProps = {
  /** Cuándo empezó y cuándo se acaba. */
  from: number;
  to: number;
  /** Ya se había acabado al escribirla: no se espera a que el iPhone la dé por vencida. */
  ended: boolean;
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
  /** Lo que hacen los botones, sin abrir la app; vacío donde el iPhone no los deja (antes de iOS 17). */
  buttons: { label: string; does: string }[];
  /** Dónde están los dibujos y cómo se llaman. */
  folder: string;
  icon: Record<Grounds, string>;
  mark: Record<'dark' | 'light' | 'red', string>;
  /** `tall`: cuánto mide de alto por cada punto de ancho. */
  bust: (Record<Grounds, string> & { tall: number }) | null;
};

export const restLayout = (p: RestProps, env: LiveActivityEnvironment) => {
  'widget';
  const over = p.ended || !!env.isStale;
  const ground = over ? 'red' : env.colorScheme === 'light' ? 'light' : 'dark';
  const c = {
    dark: {
      back: '#141414',
      text: '#f2f2f2',
      soft: '#a3a3a3',
      on: '#b32424',
      off: '#303030',
      button: '#2b2b2b',
      go: '#761414',
      onGo: '#ffffff',
    },
    light: {
      back: '#ffffff',
      text: '#0f0f0f',
      soft: '#585858',
      on: '#a31e1e',
      off: '#e0e0e0',
      button: '#ececec',
      go: '#761414',
      onGo: '#ffffff',
    },
    red: {
      back: '#761414',
      text: '#ffffff',
      soft: '#f0d2d2',
      on: '#ffffff',
      off: '#5a0e0e',
      button: '#5a0e0e',
      go: '#ffffff',
      onGo: '#761414',
    },
    // Siempre es negra.
    island: {
      back: '#000000',
      text: '#ffffff',
      soft: '#a3a3a3',
      on: '#e0413c',
      off: '#333333',
      button: '#2c2c2e',
      go: '#ffffff',
      onGo: '#000000',
    },
  };
  type Tones = typeof c.dark;
  const range = { lower: new Date(p.from), upper: new Date(p.to) };
  const clear = '#00000000';
  /** Lo que mide el reloj de 44: diez minutos o más llevan un número más. */
  const clockWidth = p.to - p.from >= 600000 ? 136 : 104;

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
        minimumScaleFactor(0.8),
        multilineTextAlignment('leading'),
        fixedSize({ horizontal: false, vertical: true }),
        frame({ height: size }),
      ]}
    />
  );
  const bust = (ground: Grounds, width: number) =>
    p.bust ? picture(p.bust[ground], width, Math.round(width * p.bust.tall)) : null;
  // Se llena mientras pasa el descanso. El tiempo que esa barra trae debajo se recorta: ya está en grande.
  const bar = (color: string, thick: number) => (
    <ProgressView
      timerInterval={range}
      countsDown={false}
      modifiers={[
        progressViewStyle('linear'),
        labelsHidden(),
        tint(color),
        foregroundStyle(clear),
        frame({ height: 4, alignment: 'top' }),
        clipped(),
        scaleEffect({ x: 1, y: thick / 4 }),
        frame({ height: thick }),
      ]}
    />
  );
  const buttons = (tones: Tones, height = 36, top = 10) =>
    p.buttons.length ? (
      <HStack spacing={8} modifiers={[padding({ top })]}>
        {p.buttons.map((b, i) => {
          const last = i === p.buttons.length - 1;
          return (
            <Button key={b.does} target={b.does} modifiers={[buttonStyle('plain')]}>
              <HStack
                modifiers={[
                  frame({ height }),
                  frame({ maxWidth: Infinity }),
                  background(last ? tones.go : tones.button),
                  cornerRadius(height / 2),
                ]}>
                {words(b.label, 'FortkaFuerte', 15, last ? tones.onGo : tones.text)}
              </HStack>
            </Button>
          );
        })}
      </HStack>
    ) : null;
  const marks = ({ on, off, text }: Tones) =>
    p.of ? (
      <HStack spacing={4}>
        {Array.from({ length: p.of }, (_, i) => (
          <RoundedRectangle
            key={String(i)}
            cornerRadius={2}
            modifiers={[
              foregroundStyle(i < p.done ? on : i === p.done ? clear : off),
              frame({ width: 12, height: 6 }),
              ...(i === p.done
                ? [
                    strokeBorder({
                      content: text,
                      style: { lineWidth: 1.5 },
                      shape: 'roundedRectangle',
                      cornerRadius: 2,
                    }),
                  ]
                : []),
            ]}
          />
        ))}
      </HStack>
    ) : null;

  const serie = (tones: Tones) =>
    p.set ? (
      <HStack spacing={8} modifiers={[layoutPriority(1)]}>
        {marks(tones)}
        {words(p.set, 'FortkaTexto', 13, tones.soft)}
      </HStack>
    ) : null;

  // La isla abierta se corta a los 160 de alto: con los botones, esta fila no puede pasar de 40.
  const small = p.bust ? Math.min(36, Math.floor(40 / p.bust.tall)) : 0;

  const card = c[ground];
  const island = c.island;
  const head = (
    <HStack spacing={7}>
      {picture(p.mark[ground], 16)}
      {words(over ? p.over : p.label, 'FortkaTexto', 14, card.soft)}
    </HStack>
  );
  return {
    banner: over ? (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ all: 14 }), activityBackgroundTint(card.back)]}>
        <HStack spacing={16}>
          <VStack alignment="leading" spacing={7} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
            {head}
            {words(p.title, 'FortkaTitulo', 26, card.text, 2)}
          </VStack>
          {bust('red', 62)}
        </HStack>
        <HStack spacing={12} modifiers={[padding({ top: 11 })]}>
          {words(p.name, 'FortkaFuerte', 17, card.text)}
          <Spacer minLength={0} />
          {serie(card)}
        </HStack>
      </VStack>
    ) : (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ all: 14 }), activityBackgroundTint(card.back)]}>
        <HStack spacing={15}>
          <VStack alignment="leading" spacing={4} modifiers={[frame({ width: clockWidth, alignment: 'leading' })]}>
            {head}
            {clock(44, card.text)}
          </VStack>
          <VStack alignment="leading" spacing={5} modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
            {words(p.name, 'FortkaFuerte', 16, card.text, 2)}
            {serie(card)}
          </VStack>
          {bust(ground, 50)}
        </HStack>
        <HStack modifiers={[padding({ top: 9 })]}>{bar(card.on, 6)}</HStack>
        {buttons(card)}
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
        <Circle modifiers={[foregroundStyle('#b32424'), frame({ width: 32, height: 32 })]} />
        {picture(p.icon.red, 21)}
      </ZStack>
    ) : (
      <ZStack>
        <ProgressView
          timerInterval={range}
          countsDown={false}
          modifiers={[
            progressViewStyle('circular'),
            labelsHidden(),
            tint(island.on),
            foregroundStyle(clear),
            frame({ width: 32, height: 32 }),
          ]}
        />
        {picture(p.icon.island, 20)}
      </ZStack>
    ),
    expandedLeading: (
      <HStack spacing={7} modifiers={[padding({ leading: 4 })]}>
        {picture(p.icon.island, 22)}
        {words(over ? p.over : p.label, 'FortkaTexto', 14, island.soft)}
      </HStack>
    ),
    expandedTrailing: p.set ? (
      <HStack modifiers={[padding({ trailing: 4, top: 3 })]}>{words(p.set, 'FortkaTexto', 14, island.soft)}</HStack>
    ) : null,
    expandedBottom: over ? (
      <VStack alignment="leading" spacing={8} modifiers={[padding({ horizontal: 4 })]}>
        <HStack spacing={12}>
          <VStack alignment="leading" modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
            {words(p.title, 'FortkaTitulo', 25, island.text, 2)}
          </VStack>
          {bust('island', 52)}
        </HStack>
        {words(p.name, 'FortkaFuerte', 16, island.text)}
      </VStack>
    ) : (
      <VStack alignment="leading" spacing={0} modifiers={[padding({ horizontal: 4 })]}>
        <HStack spacing={14}>
          <HStack modifiers={[frame({ width: clockWidth, alignment: 'leading' })]}>{clock(40, island.text)}</HStack>
          <VStack alignment="leading" modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
            {words(p.name, 'FortkaFuerte', 15, island.text, 2)}
          </VStack>
          {bust('island', small)}
        </HStack>
        <HStack modifiers={[padding({ top: 6 })]}>{bar(island.on, 5)}</HStack>
        {buttons(island, 32, 8)}
      </VStack>
    ),
  };
};
