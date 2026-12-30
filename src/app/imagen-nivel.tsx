// La imagen del último título ganado, para compartir: se escogen el fondo y el tamaño.
import { Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type Svg from 'react-native-svg';

import { levelOf, pointsOf } from '@/domain/level';
import { FRAME_EVERY, frameOf } from '@/domain/level-rewards';
import type { ImageShape } from '@/domain/outing-image';
import { trainingFor } from '@/domain/training-time';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { ImageFrame, ImageHeaderActions, ImageMessage, useImageSend } from '@/ui/image-actions';
import { PANEL, PanelTitle } from '@/ui/image-look';
import { SceneSample } from '@/ui/image-scene';
import { Tile, Tiles } from '@/ui/image-tiles';
import { titleOf } from '@/ui/level-names';
import { useGains } from '@/ui/level-parts';
import { Card } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { Segments } from '@/ui/segments';
import { TITLE_SCENES, TitleBackSample, TitleImage, type TitleSceneId } from '@/ui/title-image';
import { useToday } from '@/ui/use-today';

const SHAPES: ImageShape[] = ['historia', 'cuadrada'];

export default function LevelImageScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.level;
  const today = useToday();
  const sex = useFigureSex();
  const gains = useGains(today, true);
  const [shape, setShape] = useState<ImageShape>('historia');
  const [scene, setScene] = useState<TitleSceneId>('escudo');
  const drawing = useRef<Svg>(null);
  const level = gains ? frameOf(levelOf(pointsOf(gains)).level) * FRAME_EVERY : 0;
  const title = titleOf(level, t, sex);
  const sender = useImageSend(drawing, shape, `fortka-nivel-${level}`);
  if (!gains || !title)
    return (
      <View style={{ flex: 1, backgroundColor: c.background }}>
        <Stack.Screen options={{ title: '', headerRight: undefined }} />
      </View>
    );
  const time = trainingFor(gains[0].date, today);
  const trained = time.months || time.weeks ? k.trained(time.months, time.weeks) : '';
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.md, paddingBottom: space.xxl + REST_BAR_SPACE, gap: space.sm },
      ]}>
      <Stack.Screen options={{ title: '', headerRight: () => <ImageHeaderActions sender={sender} /> }} />
      <View style={{ alignItems: 'center', gap: space.sm, marginBottom: space.md }}>
        <ImageFrame shape={shape} clear={false} label={[k.name(level), title, trained].filter(Boolean).join(', ')}>
          <TitleImage
            ref={drawing}
            shape={shape}
            scene={scene}
            level={level}
            lead={k.name(level)}
            title={title}
            note={trained}
          />
        </ImageFrame>
        <ImageMessage message={sender.message} />
      </View>
      <Card style={PANEL}>
        <PanelTitle title={t.image.back.title} />
        <Tiles>
          {TITLE_SCENES.map((id) => (
            <Tile
              key={id}
              name={id === 'escudo' ? k.imageBack : t.gymImage.backs[id]}
              from={0}
              level={level}
              on={id === scene}
              onPress={() => {
                setScene(id);
                sender.clearMessage();
              }}>
              {id === 'escudo' ? <TitleBackSample /> : <SceneSample texture={id} tone="negro" />}
            </Tile>
          ))}
        </Tiles>
      </Card>
      <Card style={PANEL}>
        <PanelTitle title={t.image.shape.title} />
        <Segments
          options={SHAPES.map((value) => ({ value, label: t.image.shape[value] }))}
          value={shape}
          onChange={(next) => {
            setShape(next);
            sender.clearMessage();
          }}
        />
      </Card>
    </ScrollView>
  );
}
