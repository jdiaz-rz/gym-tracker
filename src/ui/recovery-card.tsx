// El código de recuperación en su tarjeta roja, en grupos de cuatro para copiarlo a mano sin perderse.
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { showCode } from '@/domain/cloud-copy';
import { useT } from '@/i18n';
import { ZoneContext, radius, space, useTheme } from '@/theme';
import { APP_NAME } from '@/ui/logo';
import { LOGO_MONO } from '@/ui/logo-shapes';
import { Txt } from '@/ui/primitives';

/** Las caras del fondo. */
const FACES = [
  ['#8d1b1b', 'M0 0h170L96 96 0 62z'],
  ['#68100f', 'M170 0h196v84L236 118 96 96z'],
  ['#7f1717', 'M366 84v126H214l22-92z'],
  ['#5c0e0e', 'M0 62l96 34 20 114H0z'],
] as const;

/** El logo en blanco, que encima del rojo es lo que se ve. */
function WhiteLogo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={LOGO_MONO} fill="#FFFFFF" />
    </Svg>
  );
}

const CELL = { width: '31.4%', height: 58, alignItems: 'center', justifyContent: 'center' } as const;

/** Sin `code` van los cuadros vacíos, para ponerla detrás del candado. */
export function RecoveryCard({ code }: { code: string | null }) {
  const c = useTheme();
  const k = useT().account.code;
  return (
    <ZoneContext value="red">
      <View
        accessible={code !== null}
        aria-hidden={code === null}
        accessibilityLabel={code ? k.spoken([...code].join(' ')) : undefined}
        style={{
          marginHorizontal: -space.md,
          paddingTop: 18,
          paddingHorizontal: space.lg,
          paddingBottom: space.lg,
          borderRadius: radius.lg,
          backgroundColor: c.accent,
          overflow: 'hidden',
        }}>
        <Svg
          viewBox="0 0 366 210"
          preserveAspectRatio="none"
          width="100%"
          height="100%"
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}>
          {FACES.map(([fill, d]) => (
            <Path key={d} d={d} fill={fill} />
          ))}
        </Svg>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <WhiteLogo size={22} />
          <Txt variant="subheading" style={{ flex: 1, color: c.onAccent }}>
            {APP_NAME}
          </Txt>
          <Txt variant="small" style={{ color: c.onAccentMuted }}>
            {k.title}
          </Txt>
        </View>
        <View
          style={{
            marginTop: space.lg,
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            rowGap: space.sm,
          }}>
          {(code ? showCode(code).split('-') : ['', '', '', '', '']).map((group, i) => (
            <View key={i} style={[CELL, { borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.34)' }]}>
              <CodeGroup ink={c.onAccent}>{group}</CodeGroup>
            </View>
          ))}
          <View style={[CELL, { opacity: 0.5 }]}>
            <WhiteLogo size={40} />
          </View>
        </View>
      </View>
    </ZoneContext>
  );
}

/** Cuatro letras del código. */
export function CodeGroup({ ink, children }: { ink: string; children: string }) {
  return (
    <Txt
      variant="heading"
      maxFontSizeMultiplier={1.1}
      numberOfLines={1}
      style={{ fontSize: 23, lineHeight: 29, letterSpacing: 1.6, marginRight: -1.6, color: ink }}>
      {children}
    </Txt>
  );
}
