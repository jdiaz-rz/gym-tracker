// Desde la bienvenida, en un celular nuevo: entrar con la cuenta y traer la copia antes de empezar.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { AccountFound } from '@/ui/account-found';
import { GoogleButton, ProblemText, WhatGoes, useEnter } from '@/ui/account-parts';
import { forgetGoogle } from '@/ui/cloud-enter';
import { getSession } from '@/ui/cloud-server';
import { leaveCloud } from '@/ui/cloud-sync';
import { copyArrived } from '@/ui/copy-arrived';
import { Icon } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { Button, Card, ScreenTitle, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';

export default function WelcomeAccountScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const rest = useRestTimer();
  const insets = useSafeAreaInsets();
  const t = useT();
  const k = t.account;
  /** Entró, pero la cuenta no tenía copias: con qué correo fue. */
  const [empty, setEmpty] = useState<string | null>(null);
  const flow = useEnter(async () => setEmpty((await getSession())?.email ?? ''));
  const leave = async () => {
    await leaveCloud(db);
    await forgetGoogle();
    flow.close();
    setEmpty(null);
  };
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xxl },
      ]}>
      <ScreenTitle>{k.welcome.title}</ScreenTitle>
      {flow.found ? (
        <View style={{ marginTop: space.lg }}>
          <AccountFound
            first
            found={flow.found}
            onArrived={async () => undefined}
            onBrought={() => copyArrived(db, rest.refresh)}
            onKept={flow.close}
            onCancel={leave}
          />
        </View>
      ) : empty !== null ? (
        <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Icon name="cloud" size={32} />
            <View accessible accessibilityLiveRegion="polite" style={{ flex: 1, gap: 2 }}>
              <Txt variant="subheading">{k.welcome.empty}</Txt>
              <Txt variant="small" style={{ color: c.textSoft }}>
                {k.welcome.emptyHint(empty)}
              </Txt>
            </View>
          </View>
          <Button title={k.welcome.go} onPress={() => router.replace('/bienvenida/unidad')} />
          <View style={{ marginVertical: -space.sm }}>
            <TextButton title={k.leave} onPress={leave} />
          </View>
        </Card>
      ) : (
        <>
          <Txt style={{ marginTop: space.sm, color: c.textSoft }}>{k.welcome.text}</Txt>
          <View style={{ marginVertical: space.lg, gap: space.sm }}>
            <GoogleButton doing={flow.doing} onPress={flow.enter} />
            <ProblemText problem={flow.problem} />
            {flow.doing ? null : <TextButton title={t.common.back} onPress={() => router.back()} />}
          </View>
          <WhatGoes />
        </>
      )}
    </ScrollView>
  );
}
