// «Cuenta»: entrar, ver cómo va la copia en la nube, llegar al código y salir.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { type CloudState, getCloudState } from '@/db/cloud-code';
import type { BackupSummary } from '@/domain/backup';
import type { CloudSession } from '@/domain/cloud-server';
import { localDate } from '@/domain/logging';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { AccountFound, CopyIsBack } from '@/ui/account-found';
import { LeaveAccount } from '@/ui/account-leave';
import { EnterTerms, GoogleButton, ProblemText, WhatGoes, useEnter } from '@/ui/account-parts';
import { CAN_ENTER, forgetGoogle } from '@/ui/cloud-enter';
import { Alert, StatusCard } from '@/ui/cloud-pieces';
import { getSession } from '@/ui/cloud-server';
import { leaveCloud, runCloud, useCloudVersion } from '@/ui/cloud-sync';
import { copyWhen } from '@/ui/copy-when';
import { currentSport } from '@/ui/current-sport';
import { codeIsFresh } from '@/ui/fresh-code';
import { Icon } from '@/ui/icon';
import { loadChoices } from '@/ui/load-choices';
import { Pair } from '@/ui/notices';
import { type Back, Page } from '@/ui/page';
import { Button, Card, Txt } from '@/ui/primitives';
import { checkConsent } from '@/ui/privacy-gate';
import { useRestTimer } from '@/ui/rest-timer';
import { FoldRow, RowsCard, SettingRow, useFold } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';

/** Lo que dice el renglón de Ajustes. */
export function accountDetail(state: CloudState | null, today: string, t: Dict): string {
  const k = t.account;
  if (!state?.user) return k.row.off;
  if (state.failed === 'sesion') return k.again.title;
  if (state.failed === 'otro-celular') return k.moved.title;
  return state.last ? k.row.on(copyWhen(state.last, today, t)) : k.row.first;
}

type Shown = { session: CloudSession | null; state: CloudState };

export function Account({ back }: { back: Back }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.account;
  const rest = useRestTimer();
  const today = localDate(new Date());
  const version = useCloudVersion();
  const fold = useFold<'que'>();
  const [data, setData] = useState<Shown | null>(null);
  /** La copia que se acaba de traer. */
  const [brought, setBrought] = useState<BackupSummary | null>(null);
  const [reads, setReads] = useState(0);
  /** Se acaba de borrar la cuenta. */
  const [deleted, setDeleted] = useState(false);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      // Cambian al subir una copia, al entrar y al salir.
      if (version < 0 || reads < 0) return;
      let alive = true;
      Promise.all([getSession(), getCloudState(db)])
        .then(([session, state]) => alive && setData({ session, state }))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, version, reads, fail]),
  );
  /** Recién entró o recién se quedó con lo de aquí: el código es lo primero que hay que guardar. */
  const showCode = async () => {
    if ((await getCloudState(db)).codeSaved) return;
    codeIsFresh();
    router.push('/codigo');
  };
  const flow = useEnter(showCode);
  const leave = async () => {
    await leaveCloud(db);
    await forgetGoogle();
    flow.close();
    setDeleted(false);
    setReads((n) => n + 1);
  };
  if (!CAN_ENTER) return <Page back={back} title={k.title} text={t.settings.missing} />;
  if (brought) {
    const gym = currentSport() === 'gym';
    return (
      <CopyIsBack
        copy={brought}
        go={t.failed.goTo(gym ? t.tabs.today : t.sports.tabs.log)}
        onGo={() => router.dismissTo(gym ? '/' : '/registrar')}
      />
    );
  }
  if (!data) return <Page back={back} title={k.title} />;

  const { session, state } = data;
  if (flow.found)
    return (
      <AccountFound
        found={flow.found}
        onArrived={async () => {
          await loadChoices(db);
          rest.refresh();
          await checkConsent(db);
        }}
        onBrought={setBrought}
        onKept={() => {
          flow.close();
          showCode();
        }}
        onCancel={leave}
        onBack={flow.close}
      />
    );
  // Sin sesión se vuelve a entrar; si ya sube otro, da igual que la sesión siga.
  const again = state.user !== null && (!session || state.failed === 'sesion');
  const google = <GoogleButton doing={flow.doing} onPress={flow.enter} />;
  const problem = <ProblemText problem={flow.problem} />;
  if (state.user === null && !session)
    return (
      // Con su llave, para que después de borrar la cuenta empiece arriba.
      <Page
        key="afuera"
        back={back}
        title={k.title}
        text={k.intro}
        foot={
          <>
            <EnterTerms />
            {google}
          </>
        }>
        {deleted ? (
          <View style={{ marginTop: 18 }}>
            <StatusCard icon="check" title={k.delete.done} text={k.delete.doneHint} />
          </View>
        ) : null}
        {flow.problem ? <View style={{ marginTop: 18 }}>{problem}</View> : null}
        <Card style={{ marginTop: 18, paddingHorizontal: space.lg }}>
          <WhatGoes />
        </Card>
        <Txt variant="small" muted style={{ marginTop: 14 }}>
          {k.where}
        </Txt>
      </Page>
    );
  const moved = !again && state.failed === 'otro-celular';
  const say = (text: string) => <Txt style={{ color: c.textSoft }}>{text}</Txt>;
  return (
    <Page back={back} title={k.title}>
      {again ? (
        <StatusCard gray icon="urgent" title={k.again.title} text={k.again.hint}>
          {say(k.again.text(session?.email ?? ''))}
          {google}
          {problem}
        </StatusCard>
      ) : state.user === null ? (
        <StatusCard gray icon="urgent" title={k.decide.title} text={k.decide.hint}>
          {say(k.decide.text(session!.email))}
          <EnterTerms />
          <Button title={flow.doing ? k.looking : k.decide.go} disabled={flow.doing !== null} onPress={flow.settle} />
          {problem}
        </StatusCard>
      ) : moved ? (
        <StatusCard gray icon="swapDay" title={k.moved.title} text={k.moved.hint}>
          {say(k.moved.text)}
          <Pair>
            <Button kind="secondary" title={k.leaveYes} onPress={leave} />
            <Button
              title={flow.doing ? k.looking : k.moved.here}
              disabled={flow.doing !== null}
              onPress={flow.settle}
            />
          </Pair>
          {problem}
          <Txt variant="small" muted>
            {k.moved.notYou}
          </Txt>
        </StatusCard>
      ) : (
        <Uploads state={state} today={today} />
      )}

      <RowsCard style={{ marginTop: space.sm, paddingVertical: 0 }}>
        {session ? <SettingRow icon="profile" title={session.email} detail={k.email} /> : null}
        {state.user ? (
          <SettingRow
            icon="lock"
            title={k.code.title}
            detail={state.codeSaved ? k.code.row : k.code.rowPending}
            warn={!state.codeSaved}
            onPress={() => router.push('/codigo')}
          />
        ) : null}
      </RowsCard>
      {moved ? null : (
        <>
          <RowsCard style={{ marginTop: space.sm, paddingVertical: 0 }}>
            <FoldRow icon="cloud" title={k.what} {...fold('que')}>
              <View style={{ marginTop: -space.lg }}>
                <WhatGoes />
                <Txt variant="small" muted>{`${k.copies} ${k.where}`}</Txt>
              </View>
            </FoldRow>
          </RowsCard>
          <LeaveAccount
            closed={again}
            onLeave={leave}
            onDeleted={() => {
              flow.close();
              setDeleted(true);
              setReads((n) => n + 1);
            }}
          />
        </>
      )}
    </Page>
  );
}

/** Cómo va la copia, y subirla sin esperar a salir de la app. */
function Uploads({ state, today }: { state: CloudState; today: string }) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.account;
  const [busy, setBusy] = useBusy();
  const [fresh, setFresh] = useState(false);
  const { last, failed } = state;
  const ok = last !== null && !failed;
  const upload = async () => {
    setBusy(true);
    setFresh(false);
    await runCloud(db);
    setFresh(!(await getCloudState(db)).failed);
    setBusy(false);
  };
  return (
    <StatusCard
      gray={!ok}
      icon={failed ? 'urgent' : 'cloud'}
      title={failed ? k.notSaved : ok ? k.saved : k.first}
      text={last ? k.savedWhen(copyWhen(last, today, t)) : k.firstHint}>
      {failed ? <Alert>{`${k.problems[failed]} ${k.retries}`}</Alert> : null}
      <Button
        kind={ok ? 'secondary' : 'primary'}
        title={busy ? k.uploading : failed ? k.uploadAgain : k.upload}
        disabled={busy}
        onPress={upload}
      />
      {fresh && ok ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="check" size={20} />
          <Txt accessibilityLiveRegion="polite" style={{ flex: 1 }}>
            {k.upToDate}
          </Txt>
        </View>
      ) : null}
    </StatusCard>
  );
}
