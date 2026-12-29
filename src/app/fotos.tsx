// Fotos del cuerpo: bloqueadas hasta poner la huella o el PIN. Agregar, comparar dos fechas, ver y borrar.
// Ninguna va en una ventana flotante: esas no quedan cubiertas al mirar las apps abiertas.
import { Stack } from 'expo-router';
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
import { PhotosLocked } from '@/ui/photo-locked';
import { Warning } from '@/ui/pieces';
import { Button, CARD_BLEED, Card, ScreenTitle, Segments, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useToday } from '@/ui/use-today';
import { type PhotoLock, usePhotoLock } from '@/ui/use-photo-lock';

/** Cuántas fechas se muestran de entrada: cada foto se lee completa. */
const SHOWN = 4;

export default function BodyPhotosScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const k = useT().bodyLog;
  const { lockable, open, lock } = usePhotoLock();
  const [adding, setAdding] = useState(false);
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
      <Stack.Screen
        options={{
          headerRight:
            log.on && open
              ? () => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={k.add}
                    accessibilityState={{ expanded: adding }}
                    onPress={() => setAdding(!adding)}
                    style={({ pressed }) => ({
                      width: 48,
                      height: 48,
                      marginRight: -10,
                      borderRadius: 15,
                      backgroundColor: c.accent,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? 0.75 : 1,
                    })}>
                    <Icon name={adding ? 'close' : 'photo'} size={26} color={c.onAccent} mono />
                  </Pressable>
                )
              : undefined,
        }}
      />
      <ScreenTitle>{k.photos}</ScreenTitle>
      {!log.on ? (
        <BodyLogOff />
      ) : !open ? (
        <PhotosLocked onUnlock={lock.unlock} />
      ) : (
        <>
          {lockable ? null : (
            <Warning style={{ marginTop: space.md }}>{Platform.OS === 'web' ? k.noLockWeb : k.noLock}</Warning>
          )}
          <Photos
            birthDate={log.birthDate}
            whilePicking={lock.whilePicking}
            adding={adding}
            onAdded={() => setAdding(false)}
          />
        </>
      )}
    </ScrollView>
  );
}

function Photos({
  birthDate,
  whilePicking,
  adding,
  onAdded,
}: {
  birthDate: string | null;
  whilePicking: PhotoLock['whilePicking'];
  /** Se pidió agregar una, con el botón de arriba. */
  adding: boolean;
  onAdded: () => void;
}) {
  const t = useT();
  const k = t.bodyLog;
  const c = useTheme();
  const today = useToday();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [pose, setPose] = useState<Pose>('frente');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [managing, setManaging] = useState(false);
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
      onAdded();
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
  const same = photos.filter((p) => p.pose === pose);
  const name = k.poses[pose];
  return (
    <View style={{ marginTop: space.lg, gap: space.sm }}>
      <View style={{ marginHorizontal: -CARD_BLEED }}>
        <Segments<Pose>
          options={POSES.map((value) => ({ value, label: k.poses[value] }))}
          value={pose}
          onChange={(p) => {
            setPose(p);
            setNotice(null);
          }}
        />
      </View>
      {notice?.bad ? <Warning>{notice.text}</Warning> : null}
      {notice && !notice.bad ? (
        <Txt variant="small" accessibilityLiveRegion="polite">
          {notice.text}
        </Txt>
      ) : null}
      {adding || same.length < 2 ? (
        <Card style={{ padding: space.lg, paddingTop: adding ? space.lg : space.xxl, gap: space.md }}>
          <View style={{ gap: 6, marginBottom: adding ? 0 : space.sm }}>
            <Txt variant="subheading" style={{ textAlign: adding ? 'left' : 'center' }}>
              {adding ? `${k.add}: ${name.toLowerCase()}` : k.only(name, same.length)}
            </Txt>
            <Txt
              variant={adding ? 'small' : 'body'}
              style={{ textAlign: adding ? 'left' : 'center', color: c.textSoft }}>
              {adding ? (same.some((p) => p.date === today) ? k.replaces : k.addHint) : k.needTwo}
            </Txt>
          </View>
          <Button icon="photo" title={k.camera} disabled={busy} onPress={() => add('camera')} />
          <Button kind="secondary" icon="gallery" title={k.library} disabled={busy} onPress={() => add('library')} />
          <Txt variant="small" muted>
            {k.libraryHint}
          </Txt>
        </Card>
      ) : null}
      {same.length > 1 ? <PhotoCompare key={`${pose}${photos.length}`} photos={same} /> : null}

      {photos.length ? (
        <RowsCard style={{ marginTop: space.lg }}>
          <SettingRow icon="gallery" title={k.manage} onPress={() => setManaging(!managing)} />
        </RowsCard>
      ) : null}
      {managing ? (
        <View style={{ marginTop: space.md }}>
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
        </View>
      ) : null}
    </View>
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
