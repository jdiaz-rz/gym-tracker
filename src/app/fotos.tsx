// Fotos del cuerpo: bloqueadas hasta poner la huella o el PIN. Agregar, comparar dos fechas, ver y borrar.
// Ninguna va en una ventana flotante: esas no quedan cubiertas al mirar las apps abiertas.
import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { getBodyLog } from '@/db/body-log';
import { addPhoto, deletePhoto, listPhotos } from '@/db/body-photos';
import { type BodyPhoto as Photo, POSES, type Pose, isAdult, photoDate, photoDays } from '@/domain/body-log';
import { localDate, shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { BodyCamera } from '@/ui/body-camera';
import { BodyLogOff } from '@/ui/body-log-card';
import { BodyPhoto } from '@/ui/body-photo';
import { Confirm } from '@/ui/confirm';
import { Icon } from '@/ui/icon';
import { PhotoCompare } from '@/ui/photo-compare';
import { pickBodyPhoto } from '@/ui/photo-files';
import { PhotosLocked } from '@/ui/photo-locked';
import { Warning } from '@/ui/pieces';
import { Button, CARD_BLEED, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';
import { useToday } from '@/ui/use-today';
import { type PhotoLock, usePhotoLock } from '@/ui/use-photo-lock';
import { useFail } from '@/ui/use-fail';

/** Cuántas fechas se muestran de entrada: cada foto se lee completa. */
const SHOWN = 4;

export default function BodyPhotosScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const k = useT().bodyLog;
  const { lockable, open, covered, lock } = usePhotoLock();
  const [log, setLog] = useState<{ on: boolean; birthDate: string | null } | null>(null);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    getBodyLog(db, localDate(new Date()))
      .then((l) => alive && setLog(l))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, fail]);
  if (!log || lockable === null) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  if (log.on && open)
    return (
      <>
        <Photos
          birthDate={log.birthDate}
          whilePicking={lock.whilePicking}
          warning={lockable ? null : Platform.OS === 'web' ? k.noLockWeb : k.noLock}
        />
        {covered ? <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]} /> : null}
      </>
    );
  return (
    <Page>
      <Stack.Screen options={{ headerShown: true, headerRight: undefined }} />
      {log.on ? <PhotosLocked onUnlock={lock.unlock} /> : <BodyLogOff />}
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  const c = useTheme();
  const k = useT().bodyLog;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{k.photos}</ScreenTitle>
      {children}
    </ScrollView>
  );
}

function Photos({
  birthDate,
  whilePicking,
  warning,
}: {
  birthDate: string | null;
  whilePicking: PhotoLock['whilePicking'];
  /** Por qué en este celular no se pueden bloquear. */
  warning: string | null;
}) {
  const t = useT();
  const k = t.bodyLog;
  const c = useTheme();
  const today = useToday();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [pose, setPose] = useState<Pose>('frente');
  const [busy, setBusy] = useBusy();
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [managing, setManaging] = useState(false);
  const [all, setAll] = useState(false);
  const [viewing, setViewing] = useState<Photo | null>(null);
  const [shooting, setShooting] = useState(false);

  const load = useCallback(async () => setPhotos(await listPhotos()), []);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    listPhotos()
      .then((list) => alive && setPhotos(list))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [fail]);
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

  const save = async (date: string, jpeg: string, note?: string) => {
    if (!isAdult(birthDate, date)) return setNotice({ text: k.tooOld, bad: true });
    await addPhoto(date, pose, jpeg);
    await load();
    setNotice({ text: [k.added(k.poses[pose], shortDate(date, t)), note].filter(Boolean).join(' ') });
  };
  const choose = async () => {
    setShooting(false);
    setBusy(true);
    setNotice(null);
    try {
      const picked = await whilePicking(pickBodyPhoto);
      if (picked) await save(photoDate(picked.taken, today), picked.jpeg, k.originalStays);
    } catch (e) {
      setNotice({ text: t.common.couldNot(e instanceof Error ? e.message : String(e)), bad: true });
    } finally {
      setBusy(false);
    }
  };

  const days = photoDays(photos);
  const same = photos.filter((p) => p.pose === pose);
  if (shooting)
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <BodyCamera
          pose={pose}
          hint={same.some((p) => p.date === today) ? k.replaces : same.length ? k.shoot.stand : k.addHint}
          whilePicking={whilePicking}
          onPose={setPose}
          onTaken={async (jpeg) => {
            await save(today, jpeg);
            setShooting(false);
          }}
          onLibrary={choose}
          onClose={() => setShooting(false)}
        />
      </>
    );

  const shoot = () => {
    setNotice(null);
    setShooting(true);
  };
  const header = (
    <Stack.Screen
      options={{
        headerShown: true,
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={k.add}
            disabled={busy}
            onPress={() => {
              setViewing(null);
              shoot();
            }}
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
            <Icon name="photo" size={26} color={c.onAccent} mono />
          </Pressable>
        ),
      }}
    />
  );
  if (viewing)
    return (
      <Page>
        {header}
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
      </Page>
    );

  return (
    <Page>
      {header}
      {warning ? <Warning style={{ marginTop: space.md }}>{warning}</Warning> : null}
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
        {same.length < 2 ? (
          <Card style={{ padding: space.lg, paddingTop: space.xxl, gap: space.md }}>
            <View style={{ gap: 6, marginBottom: space.sm }}>
              <Txt variant="subheading" style={{ textAlign: 'center' }}>
                {k.only(k.poses[pose], same.length)}
              </Txt>
              <Txt style={{ textAlign: 'center', color: c.textSoft }}>{k.needTwo}</Txt>
            </View>
            <Button icon="photo" title={k.camera} disabled={busy} onPress={shoot} />
            <Button kind="secondary" icon="gallery" title={k.library} disabled={busy} onPress={choose} />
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
                <Txt variant="subheading">{shortDate(day.date, t)}</Txt>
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
            {!all && days.length > SHOWN ? (
              <Button kind="secondary" title={k.all} onPress={() => setAll(true)} />
            ) : null}
          </View>
        ) : null}
      </View>
    </Page>
  );
}

function BigPhoto({ photo, onClose, onRemove }: { photo: Photo; onClose: () => void; onRemove: () => Promise<void> }) {
  const t = useT();
  const k = t.bodyLog;
  const [asking, setAsking] = useState(false);
  const date = shortDate(photo.date, t);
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
