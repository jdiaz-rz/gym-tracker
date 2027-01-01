// Desde la bienvenida: crear la cuenta o entrar y, en un celular nuevo, traer la copia antes de empezar.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { markWelcomed } from '@/db/welcome';
import type { BackupSummary } from '@/domain/backup';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { AccountFound, CopyIsBack } from '@/ui/account-found';
import { EnterTerms, GoogleButton, ProblemText, WhatGoes, useEnter } from '@/ui/account-parts';
import { forgetGoogle } from '@/ui/cloud-enter';
import { IconShield } from '@/ui/cloud-pieces';
import { getSession } from '@/ui/cloud-server';
import { leaveCloud } from '@/ui/cloud-sync';
import { copyArrived } from '@/ui/copy-arrived';
import { Page } from '@/ui/page';
import { TextButton } from '@/ui/pieces';
import { Button, Card, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';
import { Reason, RowsCard } from '@/ui/setting-rows';

export default function WelcomeAccountScreen() {
  const db = useSQLiteContext();
  const rest = useRestTimer();
  const t = useT();
  const k = t.account;
  const w = k.welcome;
  const back = { onPress: () => router.back() };
  /** Entró, pero la cuenta no tenía copias: con qué correo fue. */
  const [empty, setEmpty] = useState<string | null>(null);
  /** La copia que se acaba de traer. */
  const [brought, setBrought] = useState<BackupSummary | null>(null);
  const flow = useEnter(async () => setEmpty((await getSession())?.email ?? ''));
  const leave = async () => {
    await leaveCloud(db);
    await forgetGoogle();
    flow.close();
    setEmpty(null);
  };
  if (brought) return <CopyIsBack copy={brought} go={w.go} onGo={() => copyArrived(db, rest.refresh)} />;
  if (flow.found)
    return (
      <AccountFound
        first
        found={flow.found}
        // Si se cierra la app antes de «Seguir», ya no vuelve a la bienvenida.
        onArrived={() => markWelcomed(db)}
        onBrought={setBrought}
        onKept={flow.close}
        onCancel={leave}
        onBack={leave}
      />
    );
  if (empty !== null)
    return (
      <Page
        badge={<IconShield icon="cloud" height={96} />}
        title={w.empty}
        text={
          <>
            {w.emptyWith} <Txt style={{ fontWeight: '600' }}>{empty}</Txt>.
          </>
        }
        foot={
          <>
            <Button title={w.go} onPress={() => router.replace('/bienvenida/unidad')} />
            <TextButton title={w.other} onPress={leave} />
          </>
        }>
        <RowsCard style={{ marginTop: space.xl, paddingVertical: 0 }}>
          <Reason icon="ordered" {...w.alone} />
          <Reason icon="lock" {...w.code} />
        </RowsCard>
      </Page>
    );
  return (
    <Page
      back={back}
      title={w.title}
      text={w.text}
      foot={
        <>
          <EnterTerms />
          <GoogleButton doing={flow.doing} onPress={flow.enter} />
        </>
      }>
      {flow.problem ? (
        <View style={{ marginTop: 18 }}>
          <ProblemText problem={flow.problem} />
        </View>
      ) : null}
      <Card style={{ marginTop: 18, paddingHorizontal: space.lg }}>
        <WhatGoes />
      </Card>
      <Txt variant="small" muted style={{ marginTop: 14 }}>
        {k.where}
      </Txt>
    </Page>
  );
}
