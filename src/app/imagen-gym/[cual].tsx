// La imagen de un entreno (AAAA-MM-DD), de un mes (AAAA-MM) o de un año (AAAA) para compartir.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import type Svg from 'react-native-svg';

import { getGymLook, loadGymImage, saveGymLook } from '@/db/gym-image';
import { type GymLook, gymImageText, statsOf } from '@/domain/gym-image';
import { type GymImageData, pickItems } from '@/domain/gym-image-pick';
import { levelOf, pointsOf } from '@/domain/level';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { GymImage } from '@/ui/gym-image';
import { GymImageExercises } from '@/ui/gym-image-exercises';
import { GymLookEditor } from '@/ui/gym-image-look';
import { ImageFrame, ImageHeaderActions, ImageMessage, useImageSend } from '@/ui/image-actions';
import { titleOf } from '@/ui/level-names';
import { useGains } from '@/ui/level-parts';
import { Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';
import { useFail } from '@/ui/use-fail';

/** Cómo se llama el archivo. */
const NAMES: Record<GymImageData['kind'], string> = { dia: 'entreno', mes: 'mes', anio: 'anio' };

export default function GymImageScreen() {
  const { cual } = useLocalSearchParams<{ cual: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const sex = useFigureSex();
  const today = useToday();
  const { height } = useWindowDimensions();
  const [data, setData] = useState<GymImageData | null>();
  const [look, setLook] = useState<GymLook | null>(null);
  /** Los ejercicios que se quitaron. No se guarda: cada imagen empieza con todos. */
  const [out, setOut] = useState<ReadonlySet<string>>(new Set());
  const gains = useGains(today, true);
  const drawing = useRef<Svg>(null);
  const sender = useImageSend(drawing, look?.shape ?? 'historia', `fortka-${NAMES[data?.kind ?? 'dia']}-${cual}`);

  const fail = useFail();
  useEffect(() => {
    let alive = true;
    Promise.all([loadGymImage(db, cual, today), getGymLook(db)])
      .then(([loaded, saved]) => {
        if (!alive) return;
        setData(loaded);
        setLook(saved);
      })
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, cual, today, fail]);

  const ready = Boolean(data && look);
  const header = (
    <Stack.Screen
      options={{ title: '', headerRight: ready ? () => <ImageHeaderActions sender={sender} /> : undefined }}
    />
  );
  if (!data || !look) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        {header}
        <Txt muted>{data === null ? t.gymImage.missing : t.today.screen.loading}</Txt>
      </View>
    );
  }
  const level = gains ? levelOf(pointsOf(gains)).level : 1;
  const picked = pickItems(data, out);
  const text = gymImageText(data, picked, look, t);
  const said = [
    text.kicker,
    text.big ? `${text.big.amount} ${text.big.unit}` : text.title,
    look.level ? (titleOf(level, t, sex) ?? t.level.name(level)) : null,
    text.note,
    ...text.lines.map((l) => `${l.name} ${l.value}`),
    ...text.stats.map((s) => `${s.label}: ${s.value}`),
  ];
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      // La imagen se queda arriba mientras se cambia; en una pantalla baja taparía todo.
      stickyHeaderIndices={height >= 720 ? [0] : undefined}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <View
        style={{
          marginHorizontal: -space.xl,
          paddingVertical: space.sm,
          alignItems: 'center',
          gap: space.sm,
          backgroundColor: c.background,
        }}>
        {header}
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
            level={look.level && gains ? level : null}
          />
        </ImageFrame>
        <ImageMessage message={sender.message} />
      </View>
      <GymLookEditor
        look={look}
        stats={statsOf(data, picked, look)}
        kind={data.kind}
        level={level}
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
