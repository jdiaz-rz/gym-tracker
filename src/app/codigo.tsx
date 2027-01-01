// El código de recuperación: bloqueado hasta poner la huella o el PIN, para copiarlo y decir que ya se guardó.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { codeWasSaved, getCloudCode, getCloudState } from '@/db/cloud-code';
import { showCode } from '@/domain/cloud-copy';
import { texts, useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { PhotosLocked } from '@/ui/photo-locked';
import { Warning } from '@/ui/pieces';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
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
  const { lockable, open, covered, lock } = usePhotoLock(why);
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
  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: c.background }}
        contentContainerStyle={[
          contentWidth,
          { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
        ]}>
        <ScreenTitle>{k.title}</ScreenTitle>
        <Txt style={{ marginTop: space.sm, color: c.textSoft }}>{code ? k.intro : k.none}</Txt>
        {!code ? null : !open ? (
          <PhotosLocked texts={k} onUnlock={lock.unlock} />
        ) : (
          <>
            <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.lg }}>
              <CodeLetters code={code} />
              <Button
                kind="secondary"
                icon="copy"
                title={k.share}
                onPress={async () => setCopied((await lock.whilePicking(() => shareText(showCode(code)))) && WEB)}
              />
              {copied ? (
                <Txt variant="small" muted accessibilityLiveRegion="polite">
                  {k.copied}
                </Txt>
              ) : null}
            </Card>
            <Txt style={{ marginTop: space.lg }}>{k.where}</Txt>
            <Warning style={{ marginTop: space.md }}>{k.lost}</Warning>
            {saved ? null : (
              <View style={{ marginTop: space.xl }}>
                <Button
                  title={k.done}
                  onPress={async () => {
                    await codeWasSaved(db);
                    router.back();
                  }}
                />
              </View>
            )}
          </>
        )}
      </ScrollView>
      {covered ? <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]} /> : null}
    </>
  );
}

/** En grupos de cuatro, grandes, para copiarlos a mano sin perderse. */
function CodeLetters({ code }: { code: string }) {
  const c = useTheme();
  const k = useT().account.code;
  return (
    <View
      accessible
      accessibilityLabel={k.spoken([...code].join(' '))}
      style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm }}>
      {showCode(code)
        .split('-')
        .map((group, i) => (
          <View
            key={i}
            style={{
              width: '31%',
              paddingVertical: space.md,
              borderRadius: 12,
              alignItems: 'center',
              backgroundColor: c.surfaceRaised,
            }}>
            <Txt
              variant="heading"
              maxFontSizeMultiplier={1.1}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ fontSize: 24, lineHeight: 30, letterSpacing: 2 }}>
              {group}
            </Txt>
          </View>
        ))}
    </View>
  );
}
