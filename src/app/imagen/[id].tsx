// La imagen de una salida para compartir: la vista previa, lo que se puede cambiar, guardarla y compartirla.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type Svg from 'react-native-svg';

import { getImageLook, getOuting, getTrack, saveImageLook } from '@/db/outings';
import { HIDDEN_END_M, frameOf, hideEnds, placeIn } from '@/domain/map-frame';
import { IMAGE_SCALE, IMAGE_SIZES, type ImageLook, onLightMap } from '@/domain/outing-image';
import { type PathPoint, fitPath } from '@/domain/outing-path';
import { type Outing, distanceText, durationText, speedText } from '@/domain/outings';
import { outingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { MAP } from '@/map/provider';
import { useMapImage } from '@/map/use-map-image';
import { contentWidth, space, useTheme } from '@/theme';
import { CAN_SAVE_IMAGE, CAN_SHARE_IMAGE, saveImage, shareImage } from '@/ui/image-files';
import { ImageLookEditor } from '@/ui/image-look';
import { MapTrouble } from '@/ui/map-parts';
import { OutingImage, routePad } from '@/ui/outing-image';
import { Warning, Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { Squares } from '@/ui/squares';
import { svgToPng } from '@/ui/svg-png';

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
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const drawing = useRef<Svg>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([getOuting(db, id), getTrack(db, id), getImageLook(db)]).then(([outing, track, saved]) => {
      if (!alive) return;
      setLook(saved.back === 'mapa' && !MAP ? { ...saved, back: 'negro' } : saved);
      setData(outing && track ? { outing, path: fitPath(track.path, outing) } : null);
    });
    return () => {
      alive = false;
    };
  }, [db, id]);

  const sport = outingSport(data?.outing.sport);
  const size = IMAGE_SIZES[look?.shape ?? 'historia'];
  const path = data ? (hidden ? hideEnds(data.path) : data.path) : [];
  const pieces = path.map((points) => ({ fast: false, points }));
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
    setMessage(null);
    saveImageLook(db, next);
  };
  const send = async (how: 'save' | 'share') => {
    if (!drawing.current || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const png = await svgToPng(drawing.current, size.width * IMAGE_SCALE, size.height * IMAGE_SCALE);
      if (how === 'share') await shareImage(png);
      else {
        await saveImage(`fortka-${sport.id}-${outing.date}.png`, png);
        setMessage({ ok: true, text: CAN_SHARE_IMAGE ? k.saved : k.downloaded });
      }
    } catch (e) {
      setMessage({ ok: false, text: k.failed(e instanceof Error ? e.message : String(e)) });
    } finally {
      setBusy(false);
    }
  };
  // Con el mapa a medio cargar saldría sin fondo.
  const waiting = busy || map.state === 'loading';
  const shownWidth = look.shape === 'historia' ? 220 : 300;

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
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`${k.preview}. ${[distance, ...stats.map((s) => `${s.label}: ${s.value}`)].filter(Boolean).join(', ')}`}
          style={{ borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: c.tone('#3A3A3A') }}>
          {look.back === 'transparente' ? (
            <Squares width={shownWidth} height={(shownWidth * size.height) / size.width} />
          ) : null}
          <View>
            <OutingImage
              ref={drawing}
              shape={look.shape}
              shownWidth={shownWidth}
              background={look.back === 'transparente' ? null : onLightMap(look) ? '#F9F9F9' : '#0A0A0A'}
              mapUri={map.uri}
              lightMap={onLightMap(look)}
              lines={frame ? placeIn(frame, pieces).map((l) => l.points) : []}
              lineColor={look.lineColor}
              textColor={look.textColor}
              distance={distance}
              stats={stats}
            />
          </View>
        </View>
        {look.back === 'transparente' ? (
          <Txt variant="small" muted style={{ textAlign: 'center' }}>
            {k.clear}
          </Txt>
        ) : null}
        <MapTrouble state={map.state} onRetry={() => setAttempt((n) => n + 1)} />
        {frame ? null : <Warning>{k.hide.empty}</Warning>}
      </Card>

      <Wide style={{ marginTop: space.sm, gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {CAN_SHARE_IMAGE ? (
            <Button tight title={k.share} icon="share" disabled={waiting} onPress={() => send('share')} />
          ) : null}
          {CAN_SAVE_IMAGE ? (
            <View style={{ flex: 1 }}>
              <Button
                tight={CAN_SHARE_IMAGE}
                title={CAN_SHARE_IMAGE ? k.save : k.download}
                icon="import"
                kind={CAN_SHARE_IMAGE ? 'secondary' : 'primary'}
                disabled={waiting}
                onPress={() => send('save')}
              />
            </View>
          ) : null}
        </View>
        {message?.ok ? (
          <Txt accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
            {message.text}
          </Txt>
        ) : message ? (
          <Warning>{message.text}</Warning>
        ) : null}
      </Wide>

      <ImageLookEditor
        look={look}
        onChange={change}
        speedLabel={speed ? speedLabel : null}
        hasClimb={outing.climbM !== null}
        hidden={hidden}
        hiddenMeters={HIDDEN_END_M}
        onHidden={(on) => {
          setHidden(on);
          setMessage(null);
        }}
      />
    </ScrollView>
  );
}
