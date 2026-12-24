// La imagen de una salida para compartir: la vista previa, lo que se puede cambiar, guardarla y compartirla.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type Svg from 'react-native-svg';

import { getImageLook, getOuting, getTrack, saveImageLook } from '@/db/outings';
import { HIDDEN_END_M, frameOf, hideEnds, placeIn } from '@/domain/map-frame';
import { IMAGE_SCALE, IMAGE_SIZES, type ImageLook } from '@/domain/outing-image';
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
  const withStats = !!look && Object.values(look.stats).some(Boolean);
  const frame = frameOf(path.flat(), size.width, size.height, routePad(size.height, withStats));
  const map = useMapImage(look?.back === 'mapa' ? frame : null, attempt);

  const header = <Stack.Screen options={{ title: t.record.route.title }} />;
  if (!data || !look || !sport) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        {header}
        <Txt muted>{data === null ? k.missing : t.today.screen.loading}</Txt>
      </View>
    );
  }
  const { outing } = data;
  const speed = speedText(outing, sport, t);
  const stats = [
    look.stats.km ? { label: k.stats.km, value: distanceText(outing.distanceM ?? 0, t) } : null,
    look.stats.speed && speed
      ? { label: sport.speed === 'ritmo' ? t.sports.form.pace : t.sports.form.speed, value: speed }
      : null,
    look.stats.time ? { label: k.stats.time, value: durationText(outing.durationSec) } : null,
  ].filter((s) => s !== null);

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
        await saveImage(`gym-${sport.id}-${outing.date}.png`, png);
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
  const shownWidth = look.shape === 'historia' ? 210 : 290;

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
          accessibilityLabel={`${k.preview}. ${stats.map((s) => `${s.label}: ${s.value}`).join(', ')}`}
          style={{ borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: c.border }}>
          {look.back === 'transparente' ? (
            <Squares width={shownWidth} height={(shownWidth * size.height) / size.width} />
          ) : null}
          <View>
            <OutingImage
              ref={drawing}
              {...size}
              shownWidth={shownWidth}
              background={look.back === 'transparente' ? null : '#0A0A0A'}
              mapUri={map.uri}
              lines={frame ? placeIn(frame, pieces).map((l) => l.points) : []}
              lineColor={look.lineColor}
              textColor={look.textColor}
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

      <Wide style={{ marginTop: space.md, gap: space.sm }}>
        {CAN_SHARE_IMAGE ? (
          <Button title={k.share} icon="export" disabled={waiting} onPress={() => send('share')} />
        ) : null}
        {CAN_SAVE_IMAGE ? (
          <Button
            title={CAN_SHARE_IMAGE ? k.save : k.download}
            icon="import"
            kind={CAN_SHARE_IMAGE ? 'secondary' : 'primary'}
            disabled={waiting}
            onPress={() => send('save')}
          />
        ) : null}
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
        speedLabel={sport.speed === 'ritmo' ? t.sports.form.pace : t.sports.form.speed}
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
