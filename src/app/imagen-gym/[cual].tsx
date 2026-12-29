// La imagen de un entreno (AAAA-MM-DD), de un mes (AAAA-MM) o de un año (AAAA) para compartir.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type Svg from 'react-native-svg';

import { getGymLook, loadGymImage, saveGymLook } from '@/db/gym-image';
import { type GymLook, gymImageText, statsOf } from '@/domain/gym-image';
import { type GymImageData, pickItems } from '@/domain/gym-image-pick';
import { levelOf, pointsOf } from '@/domain/level';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { GymImage } from '@/ui/gym-image';
import { GymImageExercises } from '@/ui/gym-image-exercises';
import { GymLookEditor } from '@/ui/gym-image-look';
import { ImageActions, ImageFrame, useImageSend } from '@/ui/image-actions';
import { useGains } from '@/ui/level-parts';
import { Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';

/** Cómo se llama el archivo. */
const NAMES: Record<GymImageData['kind'], string> = { dia: 'entreno', mes: 'mes', anio: 'anio' };

export default function GymImageScreen() {
  const { cual } = useLocalSearchParams<{ cual: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const today = useToday();
  const [data, setData] = useState<GymImageData | null>();
  const [look, setLook] = useState<GymLook | null>(null);
  /** Los ejercicios que se quitaron. No se guarda: cada imagen empieza con todos. */
  const [out, setOut] = useState<ReadonlySet<string>>(new Set());
  const gains = useGains(today, true);
  const drawing = useRef<Svg>(null);
  const sender = useImageSend(drawing, look?.shape ?? 'historia', `fortka-${NAMES[data?.kind ?? 'dia']}-${cual}`);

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
  const picked = pickItems(data, out);
  const text = gymImageText(data, picked, look, t);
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
            muscles={picked.muscles}
            textColor={look.textColor}
            tint={look.tint}
            back={look.back}
            tone={look.tone}
            figure={look.figure}
            body={look.body}
          />
        </ImageFrame>
      </Card>
      <ImageActions sender={sender} />
      <GymLookEditor
        look={look}
        stats={statsOf(data, picked, look)}
        kind={data.kind}
        level={gains ? levelOf(pointsOf(gains)).level : 1}
        exercises={
          data.items.length > 1 ? (
            <GymImageExercises
              items={data.items}
              out={out}
              kind={data.kind}
              onChange={(next) => {
                setOut(next);
                sender.clearMessage();
              }}
            />
          ) : null
        }
        onChange={(next) => {
          setLook(next);
          sender.clearMessage();
          saveGymLook(db, next);
        }}
      />
    </ScrollView>
  );
}
