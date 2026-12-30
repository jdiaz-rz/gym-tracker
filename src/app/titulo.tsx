// Se ganó un título: la insignia nueva en grande y cuánto se lleva entrenando.
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { levelOf, pointsOf } from '@/domain/level';
import { FRAME_EVERY, frameOf } from '@/domain/level-rewards';
import { trainingFor } from '@/domain/training-time';
import { useT } from '@/i18n';
import { ZoneContext, contentWidth, palettes, space } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { LevelBadge } from '@/ui/level-badge';
import { titleOf } from '@/ui/level-names';
import { useGains } from '@/ui/level-parts';
import { Button, IconButton, Txt } from '@/ui/primitives';
import { TITLE_BACK } from '@/ui/title-image';
import { useToday } from '@/ui/use-today';

export default function NewTitleScreen() {
  const t = useT();
  const k = t.level;
  const today = useToday();
  const sex = useFigureSex();
  const insets = useSafeAreaInsets();
  const gains = useGains(today, true);
  const frame = gains ? frameOf(levelOf(pointsOf(gains)).level) : 0;
  const level = frame * FRAME_EVERY;
  const title = titleOf(level, t, sex);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const black = palettes.dark.background;
  if (!gains || !title) return <View style={{ flex: 1, backgroundColor: black }} />;
  const time = trainingFor(gains[0].date, today);
  const training = time.months || time.weeks ? k.training(k.trained(time.months, time.weeks)) : '';
  // Siempre oscura, como la insignia: también en el tema claro.
  return (
    <ZoneContext value="red">
      <View style={{ flex: 1, backgroundColor: black }}>
        <View style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
            {TITLE_BACK.map(([fill, d]) => (
              <Path key={d} d={d} fill={fill} />
            ))}
          </Svg>
        </View>
        <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: space.md, alignItems: 'flex-end' }}>
          <IconButton icon="close" label={t.common.close} color="#FFFFFF" onPress={close} />
        </View>
        <ScrollView
          contentContainerStyle={[
            contentWidth,
            { flexGrow: 1, justifyContent: 'center', paddingHorizontal: space.xl, paddingBottom: space.xl },
          ]}>
          <View accessible style={{ alignItems: 'center' }}>
            <LevelBadge level={level} size={310} maxWidth={300} />
            <Txt
              variant="subheading"
              style={{ marginTop: space.xxl, fontWeight: '400', color: palettes.dark.textSoft }}>
              {k.up(level)}
            </Txt>
            <Txt
              accessibilityRole="header"
              variant="hero"
              style={{ marginTop: space.xs, fontSize: 44, lineHeight: 47, textAlign: 'center', color: '#FFFFFF' }}>
              {`${k.now}\n${title}`}
            </Txt>
            <Txt style={{ maxWidth: 310, marginTop: 14, textAlign: 'center', color: palettes.dark.textSoft }}>
              {[training, k.changed].filter(Boolean).join(' ')}
            </Txt>
          </View>
        </ScrollView>
        <View style={[contentWidth, { padding: space.md, paddingBottom: insets.bottom + space.xl, gap: space.sm }]}>
          <Button title={k.go} onPress={close} />
          <Button kind="secondary" icon="share" title={t.image.share} onPress={() => router.push('/imagen-nivel')} />
        </View>
      </View>
    </ZoneContext>
  );
}
