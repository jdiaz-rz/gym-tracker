// El código de recuperación: recién creado, para guardarlo; después, bloqueado hasta poner la huella o el PIN.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { codeWasSaved, getCloudCode, getCloudState } from '@/db/cloud-code';
import { showCode } from '@/domain/cloud-copy';
import { texts, useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Alert } from '@/ui/cloud-pieces';
import { takeFresh } from '@/ui/fresh-code';
import { Page } from '@/ui/page';
import { PhotosLocked } from '@/ui/photo-locked';
import { Button } from '@/ui/primitives';
import { RecoveryCard } from '@/ui/recovery-card';
import { shareText } from '@/ui/share-text';
import { useFail } from '@/ui/use-fail';
import { usePhotoLock } from '@/ui/use-photo-lock';

/** El menú de compartir ya dice si se copió; en la web no sale ninguno. */
const WEB = Platform.OS === 'web';
const why = () => texts().account.code.unlockTitle;

export default function RecoveryCodeScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const k = useT().account.code;
  const [fresh] = useState(takeFresh);
  const { lockable, open, covered, lock } = usePhotoLock(why, fresh);
  const [data, setData] = useState<{ code: string | null; saved: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    Promise.all([getCloudCode(db), getCloudState(db)])
      .then(([code, { codeSaved }]) => alive && setData({ code, saved: codeSaved }))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, fail]);
  if (!data || lockable === null) return <View style={{ flex: 1, backgroundColor: c.background }} />;
  const { code, saved } = data;
  if (!code) return <Page title={k.title} text={k.none} />;
  if (!open)
    return (
      <Page title={k.title}>
        <PhotosLocked texts={k} behind={<RecoveryCard code={null} />} onUnlock={lock.unlock} />
      </Page>
    );
  return (
    <>
      <Page
        title={saved ? k.title : k.save}
        text={k.intro}
        foot={
          saved ? null : (
            <Button
              title={k.done}
              onPress={async () => {
                await codeWasSaved(db);
                router.back();
              }}
            />
          )
        }>
        <View style={{ marginTop: 20 }}>
          <RecoveryCard code={code} />
        </View>
        <View style={{ marginTop: space.sm, marginHorizontal: -space.md }}>
          <Button
            kind="secondary"
            icon="copy"
            title={copied ? k.copied : k.share}
            onPress={async () => setCopied((await lock.whilePicking(() => shareText(showCode(code)))) && WEB)}
          />
        </View>
        <View style={{ marginTop: 22, gap: 14 }}>
          <Alert icon="edit">{k.keep}</Alert>
          <Alert icon="lock">{k.secret}</Alert>
          <Alert lead={k.lost.lead}>{k.lost.text}</Alert>
        </View>
      </Page>
      {covered ? <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]} /> : null}
    </>
  );
}
