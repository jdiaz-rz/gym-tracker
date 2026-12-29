// Cómo se ve cada widget, con datos de muestra, en la página para escogerlos.
import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Muscle } from '@/domain/anatomy';
import { capitalize } from '@/domain/logging';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { BodyPair } from '@/ui/body-mini';
import { ExercisePicture } from '@/ui/exercise-picture';
import { GoCircle } from '@/ui/gps-card';
import { Icon, type IconName } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

const HEIGHT = 195;
const LIT = new Set<Muscle>(['pecho', 'dorsal', 'espalda_media']);
const PICTURE = { like: 'press-pecho-sentado.maquina', drawing: null, equipment: 'maquina' } as const;
/** Series de cada ejercicio y cuánto va. */
const PARTS = [4, 3, 3, 4, 3, 3, 3, 3];
const DONE = [1, 0.67];
/** Sin nada: un día que pasó sin entrenar y los que faltan. */
const WEEK: IconName[][] = [['gym'], ['gym', 'running'], [], ['cycling'], [], [], []];
const TODAY = 3;
/** El recorrido del fondo de lo que toca grabar, del tablero. */
const ROUTE =
  'M176 244C205 205 232 160 252 118C262 96 268 78 256 66C238 50 214 40 196 30C184 23 174 28 168 38C142 84 112 140 84 190C74 208 72 222 88 232C110 244 130 254 148 262C160 267 170 256 176 244';

function Frame({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const c = useTheme();
  return (
    <View
      // Es un dibujo: lo que hace falta oír ya está escrito arriba.
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          height: HEIGHT,
          borderRadius: 26,
          padding: 16,
          overflow: 'hidden',
          backgroundColor: c.light ? '#FFFFFF' : '#141414',
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function TodaySample() {
  const c = useTheme();
  const t = useT();
  const k = t.widget;
  return (
    <Frame>
      <View style={{ position: 'absolute', right: 16, top: 16, height: 54, overflow: 'hidden' }}>
        <BodyPair lit={LIT} width={44} gap={8} />
      </View>
      <Txt maxFontSizeMultiplier={1} variant="small" muted style={{ lineHeight: 17 }}>
        {k.today}
      </Txt>
      <Txt
        maxFontSizeMultiplier={1}
        variant="heading"
        numberOfLines={1}
        style={{ fontSize: 20, lineHeight: 26, marginRight: 100 }}>
        {k.page.sample.day}
      </Txt>
      <Txt maxFontSizeMultiplier={1} variant="small" muted style={{ lineHeight: 18, marginTop: 2 }}>
        {k.count(6, 26)}
      </Txt>
      <View style={{ flexDirection: 'row', gap: 3, marginTop: 'auto' }}>
        {PARTS.map((sets, i) => (
          <View
            key={i}
            style={{
              flex: sets,
              height: 7,
              borderRadius: 3.5,
              overflow: 'hidden',
              backgroundColor: c.light ? '#E4E4E4' : '#303030',
            }}>
            <View style={{ width: `${(DONE[i] ?? 0) * 100}%`, height: 7, backgroundColor: '#B32424' }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 15 }}>
        <ExercisePicture of={PICTURE} size={48} />
        <View style={{ flex: 1 }}>
          <Txt
            maxFontSizeMultiplier={1}
            variant="subheading"
            numberOfLines={1}
            style={{ fontSize: 16, lineHeight: 20 }}>
            {k.page.sample.next}
          </Txt>
          <Txt maxFontSizeMultiplier={1} variant="small" muted style={{ lineHeight: 17 }}>
            {capitalize(t.session.rest.nextSet(3, 3))}
          </Txt>
        </View>
        <GoCircle size={48} red />
      </View>
    </Frame>
  );
}

export function WeekSample() {
  const c = useTheme();
  const t = useT();
  const days = WEEK.filter((d) => d.length).length;
  return (
    <Frame>
      <Txt maxFontSizeMultiplier={1} variant="heading" style={{ fontSize: 21, lineHeight: 25 }}>
        {t.widget.week.title}
      </Txt>
      <Txt maxFontSizeMultiplier={1} variant="small" muted style={{ lineHeight: 18 }}>
        {`${days} ${t.allSports.daysLabel(days)}`}
      </Txt>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 'auto' }}>
        {WEEK.map((icons, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <View
              style={{
                alignSelf: 'stretch',
                height: 90,
                borderRadius: 13,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                borderWidth: i === TODAY ? 2 : icons.length ? 0 : 1,
                borderColor: i === TODAY ? c.text : c.light ? '#E4E4E4' : '#303030',
                backgroundColor: icons.length ? (c.light ? '#ECECEC' : '#262626') : 'transparent',
              }}>
              {icons.map((icon) => (
                <Icon key={icon} name={icon} size={icons.length > 1 ? 28 : 31} />
              ))}
              {!icons.length && i < TODAY ? (
                <View style={{ width: 10, height: 2, backgroundColor: c.textMuted }} />
              ) : null}
            </View>
            <Txt
              maxFontSizeMultiplier={1}
              variant={i === TODAY ? 'subheading' : 'small'}
              style={{ fontSize: 13, lineHeight: 15, color: i === TODAY ? c.text : c.textMuted }}>
              {t.common.weekdayInitials[i]}
            </Txt>
          </View>
        ))}
      </View>
    </Frame>
  );
}

export function OutingSample() {
  const c = useTheme();
  const t = useT();
  return (
    <Frame style={{ width: 171, backgroundColor: c.accent }}>
      <Svg
        viewBox="40 0 260 290"
        width={236}
        height={264}
        style={{ position: 'absolute', right: -26, top: -58, transform: [{ rotate: '38deg' }] }}>
        <Path d={ROUTE} fill="none" stroke="#96201F" strokeWidth={7} strokeLinejoin="round" />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt maxFontSizeMultiplier={1} variant="small" style={{ color: c.onAccentMuted }}>
          {t.plan.due}
        </Txt>
        <Icon name="running" size={34} color={c.onAccent} mono="macizo" />
      </View>
      <Txt maxFontSizeMultiplier={1} variant="heading" style={{ fontSize: 24, lineHeight: 28, color: c.onAccent }}>
        {t.widget.page.sample.outing}
      </Txt>
      <View
        style={{
          height: 48,
          marginTop: 'auto',
          borderRadius: 24,
          backgroundColor: c.onAccent,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
        }}>
        <Icon name="go" size={15} color={c.accent} />
        <Txt maxFontSizeMultiplier={1} variant="subheading" style={{ fontSize: 16, color: c.accent }}>
          {t.widget.outing.record}
        </Txt>
      </View>
    </Frame>
  );
}
