// Se ganó un título: la insignia nueva en grande, cuánto se lleva entrenando y la imagen para compartirlo.
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { levelOf, pointsOf } from '@/domain/level';
import { FRAME_EVERY, frameOf } from '@/domain/level-rewards';
import { trainingFor } from '@/domain/training-time';
import { useT } from '@/i18n';
import { ZoneContext, contentWidth, palettes, space } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { ImageActions, ImageFrame, useImageSend } from '@/ui/image-actions';
import { LevelBadge } from '@/ui/level-badge';
import { titleOf } from '@/ui/level-names';
import { useGains } from '@/ui/level-parts';
import { Button, IconButton, Txt } from '@/ui/primitives';
import { TITLE_BACK, TitleImage } from '@/ui/title-image';
import { useToday } from '@/ui/use-today';

export default function NewTitleScreen() {
  const t = useT();
  const k = t.level;
  const today = useToday();
  const sex = useFigureSex();
  const insets = useSafeAreaInsets();
  const gains = useGains(today, true);
  const drawing = useRef<Svg>(null);
  const [sharing, setSharing] = useState(false);
  const frame = gains ? frameOf(levelOf(pointsOf(gains)).level) : 0;
  const level = frame * FRAME_EVERY;
  const title = titleOf(level, t, sex);
  const sender = useImageSend(drawing, 'historia', `fortka-nivel-${level}`);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const black = palettes.dark.background;
  if (!gains || !title) return <View style={{ flex: 1, backgroundColor: black }} />;
  const time = trainingFor(gains[0].date, today);
  const training = time.months || time.weeks ? k.training(time.months, time.weeks) : '';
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
          <IconButton
            icon="close"
            label={t.common.close}
            color="#FFFFFF"
            onPress={sharing ? () => setSharing(false) : close}
          />
        </View>
        <ScrollView
          contentContainerStyle={[
            contentWidth,
            { flexGrow: 1, justifyContent: 'center', paddingHorizontal: space.xl, paddingBottom: space.xl },
          ]}>
          {sharing ? (
            <View style={{ alignItems: 'center', gap: space.lg }}>
              <ImageFrame shape="historia" clear={false} label={`${k.up(level)}. ${k.now} ${title}`}>
                <TitleImage ref={drawing} level={level} lead={k.now} title={title} note={training} />
              </ImageFrame>
              <View style={{ alignSelf: 'stretch' }}>
                <ImageActions sender={sender} />
              </View>
            </View>
          ) : (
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
          )}
        </ScrollView>
        {sharing ? null : (
          <View style={[contentWidth, { padding: space.md, paddingBottom: insets.bottom + space.xl, gap: space.sm }]}>
            <Button title={k.go} onPress={close} />
            <Button kind="secondary" icon="share" title={t.image.share} onPress={() => setSharing(true)} />
          </View>
        )}
      </View>
    </ZoneContext>
  );
}
