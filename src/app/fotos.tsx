// Fotos del cuerpo: bloqueadas hasta poner la huella o el PIN. Agregar, comparar dos fechas, ver y borrar.
// Ninguna va en una ventana flotante: esas no quedan cubiertas al mirar las apps abiertas.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, View } from 'react-native';

import { getBodyLog } from '@/db/body-log';
import { addPhoto, deletePhoto, listPhotos } from '@/db/body-photos';
import { type BodyPhoto as Photo, POSES, type Pose, isAdult, photoDate, photoDays } from '@/domain/body-log';
import { localDate, shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyLogOff } from '@/ui/body-log-card';
import { BodyPhoto } from '@/ui/body-photo';
import { Confirm } from '@/ui/confirm';
import { Icon } from '@/ui/icon';
import { PhotoCompare } from '@/ui/photo-compare';
import { type PhotoSource, pickBodyPhoto } from '@/ui/photo-files';
import { TextButton, Warning, Wide } from '@/ui/pieces';
import { Button, Card, ScreenTitle, SectionLabel, Segments, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useToday } from '@/ui/use-today';
import { type PhotoLock, usePhotoLock } from '@/ui/use-photo-lock';

/** Cuántas fechas se muestran de entrada: cada foto se lee completa. */
const SHOWN = 4;

export default function BodyPhotosScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const k = useT().bodyLog;
  const { lockable, open, lock } = usePhotoLock();
  const [log, setLog] = useState<{ on: boolean; birthDate: string | null } | null>(null);
  useEffect(() => {
    let alive = true;
    getBodyLog(db, localDate(new Date())).then((l) => alive && setLog(l));
    return () => {
      alive = false;
    };
  }, [db]);
  if (!log || lockable === null) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.photos}</ScreenTitle>
      {!log.on ? (
        <BodyLogOff />
      ) : !open ? (
        <Card style={{ marginTop: space.lg, padding: space.xl, gap: space.md, alignItems: 'center' }}>
          <Icon name="lock" size={44} />
          <Txt variant="subheading" style={{ textAlign: 'center' }}>
            {k.locked}
          </Txt>
          <Txt variant="small" muted style={{ textAlign: 'center' }}>
            {k.lockedHint}
          </Txt>
          <View style={{ alignSelf: 'stretch' }}>
            <Button title={k.unlock} onPress={lock.unlock} />
          </View>
        </Card>
      ) : (
        <>
          {lockable ? null : (
            <Warning style={{ marginTop: space.md }}>{Platform.OS === 'web' ? k.noLockWeb : k.noLock}</Warning>
          )}
          <Photos birthDate={log.birthDate} whilePicking={lock.whilePicking} />
        </>
      )}
    </ScrollView>
  );
}

function Photos({ birthDate, whilePicking }: { birthDate: string | null; whilePicking: PhotoLock['whilePicking'] }) {
  const t = useT();
  const k = t.bodyLog;
  const today = useToday();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [pose, setPose] = useState<Pose>('frente');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [all, setAll] = useState(false);
  const [viewing, setViewing] = useState<Photo | null>(null);

  const load = useCallback(async () => setPhotos(await listPhotos()), []);
  useEffect(() => {
    let alive = true;
    listPhotos().then((list) => alive && setPhotos(list));
    return () => {
      alive = false;
    };
  }, []);
  // «Atrás» del celular cierra la foto en grande y no la pantalla.
  useEffect(() => {
    if (!viewing || Platform.OS === 'web') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      setViewing(null);
      return true;
    });
    return () => listener.remove();
  }, [viewing]);
  if (!photos) return null;

  const add = async (source: PhotoSource) => {
    setBusy(true);
    setNotice(null);
    try {
      const picked = await whilePicking(() => pickBodyPhoto(source));
      if (!picked) return;
      const date = source === 'camera' ? today : photoDate(picked.taken, today);
      if (!isAdult(birthDate, date)) return setNotice({ text: k.tooOld, bad: true });
      await addPhoto(date, pose, picked.jpeg);
      await load();
      setNotice({ text: k.added(k.poses[pose], shortDate(date, t)) });
    } catch (e) {
      setNotice({ text: t.common.couldNot(e instanceof Error ? e.message : String(e)), bad: true });
    } finally {
      setBusy(false);
    }
  };

  if (viewing)
    return (
      <BigPhoto
        photo={viewing}
        onClose={() => setViewing(null)}
        onRemove={async () => {
          await deletePhoto(viewing.id);
          await load();
          setViewing(null);
          setNotice(null);
        }}
      />
    );

  const days = photoDays(photos);
  return (
    <>
      <SectionLabel>{k.add}</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Segments<Pose>
          options={POSES.map((value) => ({ value, label: k.poses[value] }))}
          value={pose}
          onChange={(p) => {
            setPose(p);
            setNotice(null);
          }}
        />
        <Txt variant="small" muted>
          {photos.some((p) => p.date === today && p.pose === pose) ? k.replaces : k.addHint}
        </Txt>
        <Button icon="photo" title={k.camera} disabled={busy} onPress={() => add('camera')} />
        <Button kind="secondary" icon="gallery" title={k.library} disabled={busy} onPress={() => add('library')} />
        <Txt variant="small" muted>
          {k.libraryHint}
        </Txt>
        {notice?.bad ? <Warning>{notice.text}</Warning> : null}
        {notice && !notice.bad ? <Txt accessibilityLiveRegion="polite">{notice.text}</Txt> : null}
      </Card>

      {photos.length ? (
        <>
          <SectionLabel>{k.compare}</SectionLabel>
          <PhotoCompare key={photos.length} photos={photos} />
        </>
      ) : null}

      <SectionLabel>{k.byDate}</SectionLabel>
      {photos.length ? null : <Txt muted>{k.noPhotos}</Txt>}
      {(all ? days : days.slice(0, SHOWN)).map((day) => (
        <View key={day.date} style={{ marginBottom: space.lg, gap: space.sm }}>
          <Txt variant="subheading">
            {shortDate(day.date, t)} {day.date.slice(0, 4)}
          </Txt>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {POSES.map((p) => {
              const photo = day.photos.find((x) => x.pose === p);
              return photo ? (
                <Pressable
                  key={p}
                  accessibilityRole="button"
                  accessibilityLabel={k.photoOf(k.poses[p], shortDate(day.date, t))}
                  onPress={() => setViewing(photo)}
                  style={({ pressed }) => ({ flex: 1, gap: space.xs, opacity: pressed ? 0.7 : 1 })}>
                  <BodyPhoto photo={photo} />
                  <Txt variant="small" muted style={{ textAlign: 'center' }}>
                    {k.poses[p]}
                  </Txt>
                </Pressable>
              ) : (
                <View key={p} style={{ flex: 1 }} />
              );
            })}
          </View>
        </View>
      ))}
      {!all && days.length > SHOWN ? <Button kind="secondary" title={k.all} onPress={() => setAll(true)} /> : null}
      <Wide style={{ marginTop: space.sm }}>
        <TextButton title={k.seeMeasures} onPress={() => router.push('/medidas')} />
      </Wide>
    </>
  );
}

function BigPhoto({ photo, onClose, onRemove }: { photo: Photo; onClose: () => void; onRemove: () => Promise<void> }) {
  const t = useT();
  const k = t.bodyLog;
  const [asking, setAsking] = useState(false);
  const date = `${shortDate(photo.date, t)} ${photo.date.slice(0, 4)}`;
  return (
    <View style={{ marginTop: space.md, gap: space.md }}>
      <Txt variant="subheading">
        {k.poses[photo.pose]}, {date}
      </Txt>
      <BodyPhoto photo={photo} whole />
      {asking ? (
        <Confirm
          loose
          text={k.photoRemoveAsk(date)}
          note={k.photoRemoveNote}
          yes={k.removeYes}
          onYes={onRemove}
          onNo={() => setAsking(false)}
        />
      ) : (
        <>
          <Button title={k.close} onPress={onClose} />
          <Button kind="secondary" icon="trash" title={k.remove} onPress={() => setAsking(true)} />
        </>
      )}
    </View>
  );
}
