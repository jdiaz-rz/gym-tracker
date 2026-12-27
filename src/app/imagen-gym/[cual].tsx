// La imagen de un entreno (AAAA-MM-DD) o de un mes (AAAA-MM) para compartir.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type Svg from 'react-native-svg';

import { getGymLook, loadGymImage, saveGymLook } from '@/db/gym-image';
import { type GymImageData, type GymLook, gymImageText, statsOf } from '@/domain/gym-image';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { GymImage } from '@/ui/gym-image';
import { GymLookEditor } from '@/ui/gym-image-look';
import { ImageActions, ImageFrame, useImageSend } from '@/ui/image-actions';
import { Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';

export default function GymImageScreen() {
  const { cual } = useLocalSearchParams<{ cual: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const today = useToday();
  const [data, setData] = useState<GymImageData | null>();
  const [look, setLook] = useState<GymLook | null>(null);
  const drawing = useRef<Svg>(null);
  const month = data?.kind === 'mes';
  const sender = useImageSend(drawing, look?.shape ?? 'historia', `fortka-${month ? 'mes' : 'entreno'}-${cual}`);

  useEffect(() => {
    let alive = true;
    Promise.all([loadGymImage(db, cual, today), getGymLook(db)]).then(([loaded, saved]) => {
      if (!alive) return;
      setData(loaded);
      setLook(saved);
    });
    return () => {
      alive = false;
    };
  }, [db, cual, today]);

  const header = <Stack.Screen options={{ title: '' }} />;
  if (!data || !look) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        {header}
        <Txt muted>{data === null ? t.gymImage.missing : t.today.screen.loading}</Txt>
      </View>
    );
  }
  const text = gymImageText(data, look, t);
  const said = [
    text.kicker,
    text.title ?? `${text.big?.amount} ${text.big?.unit}`,
    text.note,
    ...text.lines.map((l) => `${l.name} ${l.value}`),
    ...text.stats.map((s) => `${s.label}: ${s.value}`),
  ];
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      {header}
      <ScreenTitle style={{ marginBottom: 18 }}>{t.image.title}</ScreenTitle>
      <Card style={{ padding: space.lg, gap: space.md, alignItems: 'center' }}>
        <ImageFrame shape={look.shape} clear={look.back === 'transparente'} label={said.filter(Boolean).join(', ')}>
          <GymImage
            ref={drawing}
            shape={look.shape}
            text={text}
            muscles={data.muscles}
            textColor={look.textColor}
            bodyColor={look.bodyColor}
            clear={look.back === 'transparente'}
          />
        </ImageFrame>
      </Card>
      <ImageActions sender={sender} />
      <GymLookEditor
        look={look}
        stats={statsOf(data, look.shape)}
        month={month}
        onChange={(next) => {
          setLook(next);
          sender.clearMessage();
          saveGymLook(db, next);
        }}
      />
    </ScrollView>
  );
}
