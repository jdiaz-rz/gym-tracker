// «Cuenta» en Ajustes: entrar, ver cómo va la copia en la nube, llegar al código y salir.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { View } from 'react-native';

import { type CloudState, getCloudState } from '@/db/cloud-code';
import type { CloudSession } from '@/domain/cloud-server';
import { localDate } from '@/domain/logging';
import { clockText } from '@/domain/outing-reminder';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { AccountFound } from '@/ui/account-found';
import { GoogleButton, ProblemText, WhatGoes, useEnter } from '@/ui/account-parts';
import { daysAgo } from '@/ui/backup-section';
import { CAN_ENTER, forgetGoogle } from '@/ui/cloud-enter';
import { getSession } from '@/ui/cloud-server';
import { leaveCloud, runCloud, useCloudVersion } from '@/ui/cloud-sync';
import { Confirm } from '@/ui/confirm';
import { Icon } from '@/ui/icon';
import { loadChoices } from '@/ui/load-choices';
import { TextButton } from '@/ui/pieces';
import { Button, Card, CheckMark, SectionLabel, Txt } from '@/ui/primitives';
import { checkConsent } from '@/ui/privacy-gate';
import { useRestTimer } from '@/ui/rest-timer';
import { RowsCard, SettingRow } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';

/** «hoy, 3:40 p. m.» */
export function copyWhen(iso: string, today: string, t: Dict): string {
  const at = new Date(iso);
  return t.autoBackup.when(
    t.common.ago(daysAgo(iso, today)),
    clockText({ hour: at.getHours(), minute: at.getMinutes() }, t),
  );
}

/** Lo que dice el renglón de Ajustes. */
export function accountDetail(state: CloudState | null, today: string, t: Dict): string {
  const k = t.account;
  if (!state?.user) return k.row.off;
  if (state.failed === 'sesion') return k.again.title;
  if (state.failed === 'otro-celular') return k.moved.title;
  return state.last ? k.row.on(copyWhen(state.last, today, t)) : k.row.first;
}

type Shown = { session: CloudSession | null; state: CloudState };

export function AccountSettings() {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.account;
  const rest = useRestTimer();
  const today = localDate(new Date());
  const version = useCloudVersion();
  const [data, setData] = useState<Shown | null>(null);
  const [brought, setBrought] = useState(false);
  const [reads, setReads] = useState(0);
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
    if (!(await getCloudState(db)).codeSaved) router.push('/codigo');
  };
  const flow = useEnter(showCode);
  const leave = async () => {
    await leaveCloud(db);
    await forgetGoogle();
    flow.close();
    setBrought(false);
    setReads((n) => n + 1);
  };
  if (!CAN_ENTER) return <Txt muted>{t.settings.missing}</Txt>;
  if (!data) return null;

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
        onBrought={() => {
          flow.close();
          setBrought(true);
          showCode();
        }}
        onKept={() => {
          flow.close();
          showCode();
        }}
        onCancel={leave}
      />
    );
  // Sin sesión se vuelve a entrar; si ya sube otro, da igual que la sesión siga.
  const again = state.user !== null && (!session || state.failed === 'sesion');
  if (state.user === null && !session)
    return (
      <View>
        <Txt style={{ marginTop: -space.sm, color: c.textSoft }}>{k.intro}</Txt>
        <View style={{ marginTop: space.lg, marginBottom: space.lg, gap: space.sm }}>
          <GoogleButton doing={flow.doing} onPress={flow.enter} />
          <ProblemText problem={flow.problem} />
        </View>
        <WhatGoes />
      </View>
    );
  return (
    <View>
      {brought ? (
        <Card style={{ marginBottom: space.sm, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <CheckMark on size={30} />
          <View accessible accessibilityLiveRegion="polite" style={{ flex: 1 }}>
            <Txt variant="subheading">{k.found.done}</Txt>
            <Txt variant="small" muted>
              {k.found.doneHint}
            </Txt>
          </View>
        </Card>
      ) : null}
      {again ? (
        <Problem title={k.again.title} text={k.again.text(session?.email ?? '')}>
          <GoogleButton doing={flow.doing} onPress={flow.enter} />
          <ProblemText problem={flow.problem} />
        </Problem>
      ) : state.user === null ? (
        <Problem title={k.decide.title} text={k.decide.text(session!.email)}>
          <Button title={flow.doing ? k.looking : k.decide.go} disabled={flow.doing !== null} onPress={flow.settle} />
          <ProblemText problem={flow.problem} />
        </Problem>
      ) : state.failed === 'otro-celular' ? (
        <Problem title={k.moved.title} text={`${k.moved.text} ${k.moved.notYou}`}>
          <Button
            kind="secondary"
            title={flow.doing ? k.looking : k.moved.here}
            disabled={flow.doing !== null}
            onPress={flow.settle}
          />
          <ProblemText problem={flow.problem} />
        </Problem>
      ) : (
        <Uploads state={state} today={today} />
      )}

      <RowsCard style={{ marginTop: space.sm, paddingVertical: 0 }}>
        {session ? <SettingRow icon="profile" title={k.email} detail={session.email} /> : null}
        {state.user ? (
          <SettingRow
            icon="lock"
            title={k.code.title}
            detail={state.codeSaved ? k.code.row : k.code.rowPending}
            onPress={() => router.push('/codigo')}
          />
        ) : null}
      </RowsCard>
      <Leave onLeave={leave} />

      <SectionLabel>{k.what}</SectionLabel>
      <WhatGoes />
    </View>
  );
}

/** Cómo va la copia, y subirla sin esperar a salir de la app. */
function Uploads({ state, today }: { state: CloudState; today: string }) {
  const db = useSQLiteContext();
  const c = useTheme();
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
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {ok ? (
          <CheckMark on size={32} />
        ) : (
          <Icon name={failed ? 'urgent' : 'cloud'} size={32} color={failed ? c.warning : undefined} mono={!!failed} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Txt accessibilityRole="header" variant="subheading">
            {failed ? k.notSaved : ok ? k.saved : k.waiting}
          </Txt>
          <Txt variant="small" muted>
            {last ? k.savedWhen(copyWhen(last, today, t)) : k.waitingHint}
          </Txt>
        </View>
      </View>
      {failed ? <ProblemText problem={failed} /> : null}
      <Button kind="secondary" title={busy ? k.uploading : k.upload} disabled={busy} onPress={upload} />
      {fresh && ok ? (
        <Txt variant="small" muted accessibilityLiveRegion="polite">
          {k.upToDate}
        </Txt>
      ) : null}
    </Card>
  );
}

function Problem({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  const c = useTheme();
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="urgent" size={32} color={c.warning} mono />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt accessibilityRole="header" variant="subheading">
            {title}
          </Txt>
          <Txt variant="small" style={{ color: c.textSoft }}>
            {text}
          </Txt>
        </View>
      </View>
      {children}
    </Card>
  );
}

function Leave({ onLeave }: { onLeave: () => Promise<void> }) {
  const k = useT().account;
  const [asking, setAsking] = useState(false);
  return (
    <View style={{ marginTop: space.sm }}>
      <TextButton title={k.leave} onPress={() => setAsking(true)} />
      {asking ? (
        <Confirm
          sheet
          text={k.leaveAsk}
          keeps={k.leaveKeeps}
          note={k.leaveNote}
          yes={k.leaveYes}
          onYes={async () => {
            setAsking(false);
            await onLeave();
          }}
          onNo={() => setAsking(false)}
        />
      ) : null}
    </View>
  );
}
