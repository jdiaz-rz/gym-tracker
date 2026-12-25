// El mapa en grande: el de una salida guardada, o con `grabando` el de la que se está grabando.
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { getTrack } from '@/db/outings';
import { freshPath } from '@/domain/live-track';
import { type Piece, paintPath } from '@/domain/outing-path';
import { durationText } from '@/domain/outings';
import { type RecorderState, useRecording } from '@/gps/recorder';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Amount } from '@/ui/amount';
import { BigMap } from '@/ui/big-map';
import { RouteLegend } from '@/ui/map-parts';
import { Warning } from '@/ui/pieces';
import { Txt } from '@/ui/primitives';
import { useLiveNumbers } from '@/ui/use-live-numbers';

export default function MapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return id === 'grabando' ? <RecordingMap /> : <OutingMap id={id} />;
}

function Message({ text }: { text: string }) {
  const c = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
      <Txt muted>{text}</Txt>
    </View>
  );
}

function OutingMap({ id }: { id: string }) {
  const db = useSQLiteContext();
  const t = useT();
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  useEffect(() => {
    let alive = true;
    getTrack(db, id).then((track) => alive && setPieces(track ? paintPath(track.path) : []));
    return () => {
      alive = false;
    };
  }, [db, id]);
  if (!pieces) return <Message text={t.today.screen.loading} />;
  const begin = pieces[0]?.points[0];
  const end = pieces.at(-1)?.points.at(-1);
  if (!begin || !end) return <Message text={t.image.missing} />;
  return (
    <BigMap pieces={pieces} marks={{ begin, end }}>
      <RouteLegend fast={pieces.some((p) => p.fast)} />
    </BigMap>
  );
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
    <BigMap pieces={pieces.pieces} tail={tail} marks={{ begin, here }} follow={here}>
      <Numbers recording={recording} />
    </BigMap>
  );
}

const piecesOf = (path: Piece['points'][]): Piece[] => path.map((points) => ({ fast: false, points }));

function Numbers({ recording }: { recording: RecorderState }) {
  const t = useT();
  const k = t.record;
  const { sport, paused, km, sec, speed, signal } = useLiveNumbers(recording);
  const shown = [
    { label: k.distance, text: `${km} km` },
    { label: k.time, text: durationText(sec) },
    ...(sport.speed ? [{ label: k.now[sport.speed], text: speed }] : []),
  ];
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {shown.map((s) => (
          <View key={s.label} accessible style={{ flexGrow: 1, gap: 2 }}>
            <Txt variant="small" muted>
              {s.label}
            </Txt>
            <Amount text={s.text} size={24} unitSize={13} />
          </View>
        ))}
      </View>
      {paused || signal ? <Warning>{paused ? k.paused : signal}</Warning> : null}
    </View>
  );
}
