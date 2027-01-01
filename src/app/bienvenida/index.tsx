import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { importData, schemaVersion } from '@/db/backup';
import { parseBackup } from '@/domain/backup';
import type { LockedBackup } from '@/domain/locked-backup';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { pickBackupText } from '@/ui/backup-files';
import { lockedCopy } from '@/ui/backup-lock';
import { OpenLocked } from '@/ui/backup-password';
import { CAN_ENTER } from '@/ui/cloud-enter';
import { copyArrived } from '@/ui/copy-arrived';
import { LogoWithName } from '@/ui/logo';
import { TextButton } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { askData } from '@/ui/privacy-gate';
import { useRestTimer } from '@/ui/rest-timer';
import { useBusy } from '@/ui/use-busy';
import { WelcomeBodies } from '@/ui/welcome-bodies';

export default function WelcomeScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.welcome;
  const db = useSQLiteContext();
  const rest = useRestTimer();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [floor, setFloor] = useState(0.53);
  const [busy, setBusy] = useBusy();
  const [problem, setProblem] = useState<string | null>(null);
  /** La copia elegida tiene contraseña. */
  const [closed, setClosed] = useState<LockedBackup | null>(null);

  const start = async () => {
    if (await askData(db)) router.push('/bienvenida/unidad');
  };
  const enter = async () => {
    if (await askData(db)) router.push('/bienvenida/cuenta');
  };
  const importCopy = async () => {
    if (!(await askData(db))) return;
    await bring(async () => {
      const text = await pickBackupText(db);
      if (text === null) return null;
      const locked = lockedCopy(text, t);
      if (locked === null) return text;
      if (typeof locked === 'string') setProblem(locked);
      else setClosed(locked);
      return null;
    });
  };
  /** La app está vacía: no hay nada que comparar ni que perder. */
  const bring = async (read: () => Promise<string | null>) => {
    setBusy(true);
    setProblem(null);
    try {
      const text = await read();
      if (text === null) return;
      setClosed(null);
      const parsed = parseBackup(text, await schemaVersion(db), t);
      if (!parsed.ok) return setProblem(parsed.error);
      await importData(db, parsed.backup, new Date().toISOString());
      await copyArrived(db, rest.refresh);
    } catch (e) {
      setProblem(t.common.couldNot(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };

  if (closed)
    return <OpenLocked file={closed} onOpen={(text) => bring(async () => text)} onCancel={() => setClosed(null)} />;

  // La palabra más larga no se parte: en un celular angosto la frase se achica.
  const longest = Math.max(...k.headline.map((line) => line.length));
  const size = Math.min(68, Math.floor((Math.min(width, 520) - space.xl * 2) / (longest * 0.6)));
  const headline = {
    fontSize: size,
    lineHeight: Math.round(size * 0.98),
    letterSpacing: size * -0.02,
    fontWeight: '700',
  } as const;
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <WelcomeBodies width={width} top={insets.top} floor={floor} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[contentWidth, { minHeight: height, paddingTop: insets.top }]}>
        <View style={{ paddingHorizontal: space.xl, paddingTop: 26, flexDirection: 'row' }}>
          <LogoWithName />
        </View>
        <View style={{ flex: 1, minHeight: 200 }} />
        <View
          onLayout={(e) => setFloor(e.nativeEvent.layout.y / height)}
          style={{ paddingHorizontal: space.xl, paddingBottom: 22 }}>
          <View accessible accessibilityRole="header" accessibilityLabel={k.headline.join(' ')}>
            <Txt variant="title" maxFontSizeMultiplier={1} style={headline}>
              {k.headline[0]}
            </Txt>
            <Txt variant="title" maxFontSizeMultiplier={1} style={[headline, { color: c.tone('#7D7D7D') }]}>
              {k.headline[1]}
            </Txt>
          </View>
          <Txt style={{ marginTop: space.lg, fontSize: 17, lineHeight: 25, color: c.textSoft }}>{k.text}</Txt>
        </View>
        <View style={{ paddingHorizontal: space.md, paddingBottom: insets.bottom + space.xl, gap: space.sm }}>
          {CAN_ENTER ? (
            <>
              <Button icon="cloud" title={t.account.welcome.button} disabled={busy} onPress={enter} />
              <Button kind="secondary" title={t.account.welcome.without} disabled={busy} onPress={start} />
              <TextButton title={t.account.welcome.file} onPress={importCopy} />
            </>
          ) : (
            <>
              <Button title={k.start} disabled={busy} onPress={start} />
              <Button kind="secondary" icon="import" title={k.haveCopy} disabled={busy} onPress={importCopy} />
            </>
          )}
          {problem ? (
            <Txt
              variant="small"
              accessibilityLiveRegion="polite"
              style={{ marginHorizontal: space.md, color: c.warning }}>
              {problem}
            </Txt>
          ) : null}
          <Txt variant="small" muted style={{ marginTop: 10, marginHorizontal: space.md, textAlign: 'center' }}>
            {CAN_ENTER ? t.account.welcome.optional : Platform.OS === 'web' ? k.noAccountWeb : k.noAccount}
          </Txt>
        </View>
      </ScrollView>
    </View>
  );
}
