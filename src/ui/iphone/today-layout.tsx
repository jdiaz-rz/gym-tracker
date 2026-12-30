// El widget de Hoy en el iPhone, en sus dos tamaños. Como en `rest-layout.tsx`, solo puede usar lo que recibe, lo que está
// adentro y las piezas de `@expo/ui`. Todo lo que dice ya viene resuelto (`today-face.ts`).
import { Circle, HStack, Image, Link, ProgressView, Rectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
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
  tint,
  widgetAccentedRenderingMode,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import type { WidgetEnvironment } from 'expo-widgets';

import type { WidgetButton } from '@/domain/widget-card';

/** Un dibujo con el nombre que tiene sobre cada fondo, y su tamaño. */
export type Pic = { names: { dark?: string; light?: string; red?: string }; w: number; h: number };

/** Lo que dice un tamaño, de arriba abajo. Lo que no aplica va vacío. */
export type Face = {
  /** A dónde lleva tocarlo. */
  url: string;
  red: boolean;
  /** Al lado de `label`: listo, grabando o en pausa; y los dibujos. */
  mark: 'check' | 'dot' | 'pause' | null;
  marks: Pic[];
  label: string;
  strong: boolean;
  title: string;
  /** El tamaño del título o del reloj, y lo que lo separa de lo de arriba. */
  size: number;
  gap: number;
  /** En vez del título: avanza solo, o quieto si trae `text`. */
  clock: { from: number; to: number; down: boolean; text: string } | null;
  /** La barra de lo que falta del reloj. */
  progress: boolean;
  text: string;
  corner: Pic | null;
  cornerCheck: boolean;
  /** El dibujo de la esquina va de arriba abajo. */
  tall: boolean;
  faded: boolean;
  bar: Pic | null;
  line: [plain: string, bold: string];
  figures: { n: string; unit: string }[];
  rows: { icon: Pic; name: string; text: string }[];
  /** Abajo: lo que viene (`when` encima) o el ejercicio que sigue (`text` debajo). */
  foot: { when: string; name: string; text: string; pic?: Pic } | null;
  divider: boolean;
  play: { label: string; url: string } | null;
  buttons: WidgetButton[];
};

export type TodayFaces = { folder: string; small: Face; medium: Face };
/** Un `TodayFaces` escrito: al widget no se le puede guardar un `null`, y con uno solo se pierde todo y sale en blanco. */
export type TodayProps = { said: string };

export const todayLayout = (props: TodayProps, env: WidgetEnvironment) => {
  'widget';
  const p: TodayFaces = JSON.parse(props.said);
  const small = env.widgetFamily === 'systemSmall';
  const f = small ? p.small : p.medium;
  const ground = f.red ? 'red' : env.colorScheme === 'light' ? 'light' : 'dark';
  const c = {
    dark: { back: '#141414', text: '#f2f2f2', soft: '#a3a3a3', go: '#7d1717', onGo: '#ffffff', line: '#2a2a2a' },
    light: { back: '#ffffff', text: '#0f0f0f', soft: '#585858', go: '#7d1717', onGo: '#ffffff', line: '#dcdcdc' },
    red: { back: '#761414', text: '#ffffff', soft: '#f0d2d2', go: '#ffffff', onGo: '#761414', line: '#ffffff40' },
  }[ground];

  const picture = (pic: Pic) => (
    <Image
      uiImage={p.folder + (pic.names[ground] ?? '')}
      modifiers={[resizable(), widgetAccentedRenderingMode('fullColor'), frame({ width: pic.w, height: pic.h })]}
    />
  );
  const words = (text: string, family: string, size: number, color: string, lines = 1) => (
    <Text
      modifiers={[
        font({ family, size }),
        foregroundStyle(color),
        lineLimit(lines),
        minimumScaleFactor(0.75),
        multilineTextAlignment('leading'),
      ]}>
      {text}
    </Text>
  );
  const soft = (text: string, size: number) => words(text, 'FortkaTexto', size, c.soft);
  const strong = (text: string, size: number) => words(text, 'FortkaFuerte', size, c.text);
  const round = (name: 'checkmark' | 'play.fill', size: number, icon: number) => (
    <ZStack modifiers={[frame({ width: size, height: size })]}>
      <Circle modifiers={[foregroundStyle(c.go), frame({ width: size, height: size })]} />
      <Image systemName={name} modifiers={[font({ size: icon, weight: 'bold' }), foregroundStyle(c.onGo)]} />
    </ZStack>
  );

  const mark =
    f.mark === 'check' ? (
      round('checkmark', small ? 24 : 20, small ? 11 : 9)
    ) : f.mark === 'dot' ? (
      <Circle modifiers={[foregroundStyle(c.text), frame({ width: 9, height: 9 })]} />
    ) : f.mark === 'pause' ? (
      <Image systemName="pause.fill" modifiers={[font({ size: 12 }), foregroundStyle(c.text)]} />
    ) : null;
  const head = (
    <HStack spacing={f.mark === 'dot' || f.mark === 'pause' ? 7 : 8}>
      {mark}
      {f.marks.map((m, i) => (
        <HStack key={String(i)}>{picture(m)}</HStack>
      ))}
      {f.label ? (f.strong ? strong(f.label, 14) : soft(f.label, 14)) : null}
    </HStack>
  );
  const corner = f.cornerCheck ? (
    round('checkmark', small ? 24 : 32, small ? 11 : 14)
  ) : f.corner ? (
    <HStack modifiers={[opacity(f.faded ? 0.45 : 1), layoutPriority(1)]}>{picture(f.corner)}</HStack>
  ) : null;

  const big = f.clock ? (
    f.clock.text ? (
      words(f.clock.text, 'FortkaTitulo', f.size, c.text)
    ) : (
      <Text
        timerInterval={{ lower: new Date(f.clock.from), upper: new Date(f.clock.to) }}
        countsDown={f.clock.down}
        modifiers={[
          font({ family: 'FortkaTitulo', size: f.size }),
          monospacedDigit(),
          kerning(f.size * -0.02),
          foregroundStyle(c.text),
          lineLimit(1),
          minimumScaleFactor(0.6),
          multilineTextAlignment('leading'),
          frame({ height: f.size }),
        ]}
      />
    )
  ) : (
    words(f.title, 'FortkaTitulo', f.size, c.text, f.text || f.foot || f.buttons.length ? 2 : 4)
  );
  const progress =
    f.progress && f.clock ? (
      <ProgressView
        timerInterval={{ lower: new Date(f.clock.from), upper: new Date(f.clock.to) }}
        countsDown
        modifiers={[
          progressViewStyle('linear'),
          labelsHidden(),
          tint(c.text),
          foregroundStyle('#00000000'),
          frame({ height: 4, alignment: 'top' }),
          clipped(),
          scaleEffect({ x: 1, y: 1.75 }),
          frame({ height: 7 }),
        ]}
      />
    ) : null;
  const bar = f.bar ? (
    <Image
      uiImage={p.folder + (f.bar.names[ground] ?? '')}
      modifiers={[resizable(), widgetAccentedRenderingMode('fullColor'), frame({ height: 7 })]}
    />
  ) : null;

  const pill = (b: WidgetButton) => {
    const inside = (
      <HStack
        spacing={7}
        modifiers={[
          padding({ horizontal: small ? 11 : 14, vertical: small ? 5 : 8 }),
          background(b.kind === 'grabar' ? c.go : c.line),
          cornerRadius(17),
        ]}>
        {b.kind === 'grabar' ? <Circle modifiers={[foregroundStyle(c.onGo), frame({ width: 9, height: 9 })]} /> : null}
        {words(b.label, 'FortkaFuerte', 14, b.kind === 'grabar' ? c.onGo : c.text)}
      </HStack>
    );
    // El pequeño se toca entero.
    return small ? (
      <HStack key={b.label}>{inside}</HStack>
    ) : (
      <Link key={b.label} destination={b.url}>
        {inside}
      </Link>
    );
  };

  const foot = f.foot ? (
    <VStack alignment="leading" spacing={1}>
      {f.foot.when ? soft(f.foot.when, 13) : null}
      {strong(f.foot.name, small ? 15 : 16)}
      {f.foot.text && (small || !f.progress) ? soft(f.foot.text, 13) : null}
    </VStack>
  ) : null;
  const bottom =
    foot || f.buttons.length ? (
      <HStack alignment="center" spacing={8}>
        {foot}
        {f.buttons.length && !foot ? f.buttons.map(pill) : null}
        <Spacer minLength={0} />
        {f.foot?.text && !small && f.progress ? soft(f.foot.text, 14) : null}
        {f.foot?.pic ? picture(f.foot.pic) : null}
        {f.play && !small ? <Link destination={f.play.url}>{round('play.fill', 38, 15)}</Link> : null}
        {f.buttons.length && foot ? f.buttons.map(pill) : null}
      </HStack>
    ) : null;

  const top = (
    <VStack alignment="leading" spacing={0}>
      {small && corner ? (
        <HStack alignment="top" spacing={6}>
          {head}
          <Spacer minLength={0} />
          {corner}
        </HStack>
      ) : (
        head
      )}
      <HStack modifiers={[padding({ top: f.gap })]}>{big}</HStack>
      {f.text ? <HStack modifiers={[padding({ top: 4 })]}>{soft(f.text, 14)}</HStack> : null}
    </VStack>
  );
  // En el pequeño el dibujo va al lado del encabezado y el título usa todo el ancho.
  const upper = small ? (
    top
  ) : (
    <HStack alignment="top" spacing={12}>
      {top}
      <Spacer minLength={0} />
      {f.tall ? null : corner}
    </HStack>
  );
  const rest = (
    <VStack alignment="leading" spacing={0}>
      {upper}
      {f.progress ? <HStack modifiers={[padding({ top: 9 })]}>{progress}</HStack> : null}
      <Spacer minLength={small ? 0 : 4} />
      {f.rows.length ? (
        <VStack alignment="leading" spacing={5}>
          {f.rows.map((r, i) => (
            <HStack key={String(i)} spacing={9}>
              {picture(r.icon)}
              {strong(r.name, 15)}
              {soft(r.text, 14)}
            </HStack>
          ))}
        </VStack>
      ) : null}
      {f.line[0] || f.line[1] ? (
        <HStack spacing={4} modifiers={[padding({ top: 6, bottom: bar ? 5 : 0 })]}>
          {f.line[0] ? soft(f.line[0].trim(), 13) : null}
          {f.line[1] ? strong(f.line[1], 13) : null}
        </HStack>
      ) : null}
      {bar}
      {f.divider ? <Rectangle modifiers={[foregroundStyle(c.line), frame({ height: 1 })]} /> : null}
      {f.figures.length ? (
        <HStack spacing={10}>
          {f.figures.map((x, i) => (
            <VStack
              key={String(i)}
              alignment="leading"
              spacing={2}
              modifiers={[frame({ maxWidth: Infinity, alignment: 'leading' })]}>
              {words(x.n, 'FortkaTitulo', small ? 17 : 18, c.text)}
              {soft(x.unit, 13)}
            </VStack>
          ))}
        </HStack>
      ) : null}
      {bottom ? <HStack modifiers={[padding({ top: (bar && !small) || f.divider ? 9 : 0 })]}>{bottom}</HStack> : null}
    </VStack>
  );
  return (
    <HStack
      spacing={12}
      modifiers={[
        padding({ all: 16 }),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
        containerBackground(c.back, 'widget'),
        widgetURL(f.url),
      ]}>
      {rest}
      {f.tall && !small ? corner : null}
    </HStack>
  );
};
