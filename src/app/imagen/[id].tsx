// La imagen de una salida para compartir: la vista previa, lo que se puede cambiar, guardarla y compartirla.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type Svg from 'react-native-svg';

import { getImageLook, getOuting, getTrack, saveImageLook } from '@/db/outings';
import { levelOf, pointsOf } from '@/domain/level';
import { HIDDEN_END_M, frameOf, hideEnds, placeIn } from '@/domain/map-frame';
import { IMAGE_SIZES, type ImageLook, onLightMap } from '@/domain/outing-image';
import { type PathPoint, fitPath, paintPath } from '@/domain/outing-path';
import { type Outing, distanceText, durationText, speedText } from '@/domain/outings';
import { outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { MAP } from '@/map/provider';
import { useMapImage } from '@/map/use-map-image';
import { contentWidth, space, useTheme } from '@/theme';
import { useFigureSex } from '@/ui/current-figure';
import { ImageActions, ImageFrame, previewWidth, useImageSend } from '@/ui/image-actions';
import { ImageLookEditor } from '@/ui/image-look';
import { titleOf } from '@/ui/level-names';
import { useGains } from '@/ui/level-parts';
import { MapTrouble } from '@/ui/map-parts';
import { OutingImage, routePad } from '@/ui/outing-image';
import { Warning } from '@/ui/pieces';
import { Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';
import { useFail } from '@/ui/use-fail';

type Loaded = { outing: Outing; path: PathPoint[][] };

export default function ImageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.image;
  const [data, setData] = useState<Loaded | null>();
  const [look, setLook] = useState<ImageLook | null>(null);
  // Siempre empieza ocultando: mostrar dónde vive la persona se decide cada vez.
  const [hidden, setHidden] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const gains = useGains(useToday(), true);
  const level = gains && look?.level ? levelOf(pointsOf(gains)).level : null;
  const sex = useFigureSex();
  const drawing = useRef<Svg>(null);
  const sender = useImageSend(drawing, look?.shape ?? 'historia', `fortka-${data?.outing.sport}-${data?.outing.date}`);

  const fail = useFail();
  useEffect(() => {
    let alive = true;
    Promise.all([getOuting(db, id), getTrack(db, id), getImageLook(db)])
      .then(([outing, track, saved]) => {
        if (!alive) return;
        setLook(saved.back === 'mapa' && !MAP ? { ...saved, back: 'negro' } : saved);
        setData(outing && track ? { outing, path: fitPath(track.path, outing) } : null);
      })
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, id, fail]);

  const sport = outingSport(data?.outing.sport);
  const size = IMAGE_SIZES[look?.shape ?? 'historia'];
  const path = data ? (hidden ? hideEnds(data.path) : data.path) : [];
  const pieces = paintPath(path);
  const outing = data?.outing;
  const speed = outing && sport ? speedText(outing, sport, t) : null;
  const speedLabel = sport?.speed === 'velocidad' ? t.sports.form.speed : t.sports.form.pace;
  const distance = look?.stats.km && outing ? distanceText(outing.distanceM ?? 0, t) : null;
  const stats = [
    look?.stats.speed && speed ? { label: speedLabel, value: speed } : null,
    look?.stats.time && outing ? { label: k.stats.time, value: durationText(outing.durationSec) } : null,
    look?.stats.climb && outing && outing.climbM !== null
      ? { label: t.record.route.climb, value: `${outing.climbM} m` }
      : null,
  ].filter((s) => s !== null);
  const pad = routePad(
    look?.shape ?? 'historia',
    distance,
    stats.map((s) => s.value),
  );
  const frame = frameOf(path.flat(), size.width, size.height, pad);
  const map = useMapImage(look?.back === 'mapa' ? frame : null, attempt, look?.lightMap);

  const header = <Stack.Screen options={{ title: t.record.route.title }} />;
  if (!outing || !look || !sport) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        {header}
        <Txt muted>{data === null ? k.missing : t.today.screen.loading}</Txt>
      </View>
    );
  }
  const change = (next: ImageLook) => {
    setLook(next);
    sender.clearMessage();
    saveImageLook(db, next);
  };
  // Con el mapa a medio cargar saldría sin fondo.
  const waiting = map.state === 'loading';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      {header}
      <ScreenTitle style={{ marginBottom: 18 }}>{k.title}</ScreenTitle>
      <Card style={{ padding: space.lg, gap: space.md, alignItems: 'center' }}>
        <ImageFrame
          shape={look.shape}
          clear={look.back === 'transparente'}
          label={[
            level === null ? null : (titleOf(level, t, sex) ?? t.level.name(level)),
            distance,
            ...stats.map((s) => `${s.label}: ${s.value}`),
          ]
            .filter(Boolean)
            .join(', ')}>
          <OutingImage
            ref={drawing}
            shape={look.shape}
            shownWidth={previewWidth(look.shape)}
            background={look.back === 'transparente' ? null : onLightMap(look) ? '#F9F9F9' : '#0A0A0A'}
            mapUri={map.uri}
            lightMap={onLightMap(look)}
            lines={frame ? placeIn(frame, pieces) : []}
            lineColor={look.lineColor}
            textColor={look.textColor}
            distance={distance}
            stats={stats}
            level={level}
          />
        </ImageFrame>
        <MapTrouble state={map.state} onRetry={() => setAttempt((n) => n + 1)} />
        {frame ? null : <Warning>{k.hide.empty}</Warning>}
      </Card>

      <ImageActions sender={sender} waiting={waiting} />

      <ImageLookEditor
        look={look}
        onChange={change}
        speedLabel={speed ? speedLabel : null}
        hasClimb={outing.climbM !== null}
        hidden={hidden}
        hiddenMeters={HIDDEN_END_M}
        onHidden={(on) => {
          setHidden(on);
          sender.clearMessage();
        }}
      />
    </ScrollView>
  );
}
