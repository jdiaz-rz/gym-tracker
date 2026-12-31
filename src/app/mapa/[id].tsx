// El mapa en grande: el de una salida guardada, o con `grabando` el de la que se está grabando.
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getTrack } from '@/db/outings';
import { freshPath } from '@/domain/live-track';
import { type Piece, paintPath } from '@/domain/outing-path';
import { durationText } from '@/domain/outings';
import { isPaused } from '@/domain/recording';
import { type RecorderState, useRecording } from '@/gps/recorder';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Amount } from '@/ui/amount';
import { BigMap, MapPill, MapTop } from '@/ui/big-map';
import { LiveDot } from '@/ui/gps-card';
import { RouteLegend } from '@/ui/map-parts';
import { Warning } from '@/ui/pieces';
import { Txt } from '@/ui/primitives';
import { useLiveNumbers } from '@/ui/use-live-numbers';
import { useFail } from '@/ui/use-fail';

export default function MapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return id === 'grabando' ? <RecordingMap /> : <OutingMap id={id} />;
}

function Message({ text }: { text: string }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl, paddingTop: insets.top + 84 }}>
      <Txt muted>{text}</Txt>
      <MapTop />
    </View>
  );
}

function OutingMap({ id }: { id: string }) {
  const db = useSQLiteContext();
  const t = useT();
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    getTrack(db, id)
      .then((track) => alive && setPieces(track ? paintPath(track.path) : []))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, id, fail]);
  if (!pieces) return <Message text={t.today.screen.loading} />;
  const begin = pieces[0]?.points[0];
  const end = pieces.at(-1)?.points.at(-1);
  if (!begin || !end) return <Message text={t.image.missing} />;
  return <BigMap pieces={pieces} marks={{ begin, end }} legend={(m) => <RouteLegend pieces={pieces} colors={m} />} />;
}

function RecordingMap() {
  const recording = useRecording();
  const t = useT();
  if (recording === undefined) return <Message text={t.today.screen.loading} />;
  return recording ? <LiveMap recording={recording} /> : <Message text={t.record.map.none} />;
}

function LiveMap({ recording }: { recording: RecorderState }) {
  const t = useT();
  const { path } = recording.live;
  // Lo ya medido cambia cada varios minutos; lo reciente, con cada punto.
  const [pieces, setPieces] = useState({ path, pieces: piecesOf(path) });
  if (pieces.path !== path) setPieces({ path, pieces: piecesOf(path) });
  const tail = freshPath(recording.live);
  const begin = path.flat()[0] ?? tail[0];
  const here = tail.at(-1) ?? path.flat().at(-1);
  if (!here) return <Message text={t.record.signal.searching} />;
  return (
    <BigMap
      pieces={pieces.pieces}
      tail={tail}
      marks={{ begin, here }}
      follow={here}
      top={<Status recording={recording} />}>
      <Numbers recording={recording} />
    </BigMap>
  );
}

const piecesOf = (path: Piece['points'][]): Piece[] => path.map((points) => ({ fast: false, points }));

function Status({ recording }: { recording: RecorderState }) {
  const c = useTheme();
  const k = useT().record;
  const paused = isPaused(recording.rec);
  return (
    <MapPill>
      {paused ? (
        <View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: c.warning }} />
      ) : (
        <LiveDot size={11} color={c.tone('#E03131')} />
      )}
      <Txt accessibilityLiveRegion="polite" style={{ fontWeight: '600', color: paused ? c.warning : c.text }}>
        {paused ? k.paused : k.recording}
      </Txt>
    </MapPill>
  );
}

function Numbers({ recording }: { recording: RecorderState }) {
  const t = useT();
  const k = t.record;
  const { sport, km, sec, speed, signal } = useLiveNumbers(recording);
  const shown = [
    { label: k.distance, text: `${km} km` },
    { label: k.time, text: durationText(sec) },
    ...(sport.speed ? [{ label: k.now[sport.speed], text: speed }] : []),
  ];
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
        {shown.map((s) => (
          <View key={s.label} accessible style={{ gap: 2 }}>
            <Txt variant="small" muted>
              {s.label}
            </Txt>
            <Amount text={s.text} size={24} unitSize={13} />
          </View>
        ))}
      </View>
      {signal ? <Warning>{signal}</Warning> : null}
    </View>
  );
}
