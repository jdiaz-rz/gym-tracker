// Lo que dice en los avisos la copia en la nube: sube otro celular, hay que volver a entrar, no llega o falta guardar el código.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { type CloudState, getCloudState } from '@/db/cloud-code';
import { type CloudNotice, cloudNotice } from '@/domain/cloud-server';
import { useT } from '@/i18n';
import { daysAgo } from '@/ui/backup-section';
import { CAN_ENTER, forgetGoogle } from '@/ui/cloud-enter';
import { leaveCloud, useCloudVersion } from '@/ui/cloud-sync';
import { Notice, NoticeText, Pair } from '@/ui/notices';
import { Button } from '@/ui/primitives';
import { useFail } from '@/ui/use-fail';
import { useToday } from '@/ui/use-today';

const toAccount = () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'cuenta' } });

export function CloudNotices() {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.account;
  const n = k.notice;
  const today = useToday();
  const version = useCloudVersion();
  const [state, setState] = useState<CloudState | null>(null);
  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      // Cambia al subir una copia, al entrar y al salir.
      if (!CAN_ENTER || version < 0) return;
      let alive = true;
      getCloudState(db)
        .then((s) => alive && setState(s))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, version, fail]),
  );
  const what: CloudNotice | null = state && cloudNotice(state, state.last ? daysAgo(state.last, today) : null);
  if (!state || !what) return null;

  const leave = async () => {
    await leaveCloud(db);
    await forgetGoogle();
  };
  const see = <Button title={n.see} onPress={toAccount} />;
  switch (what) {
    case 'otro-celular':
      return (
        <Notice id="nube" icon="urgent" warn title={n.moved} detail={n.movedDetail}>
          <NoticeText>{`${n.movedText} ${k.moved.notYou}`}</NoticeText>
          <Pair>
            {see}
            <Button kind="secondary" title={k.leaveYes} onPress={leave} />
          </Pair>
        </Notice>
      );
    case 'sesion':
      return (
        <Notice id="nube" icon="urgent" warn title={n.again} detail={n.againDetail}>
          <NoticeText>{n.againText}</NoticeText>
          <Pair>
            {see}
            <Button kind="secondary" title={k.leaveYes} onPress={leave} />
          </Pair>
        </Notice>
      );
    case 'no-llega':
      return (
        <Notice
          id="nube"
          icon="urgent"
          warn
          title={n.late}
          detail={n.lateDetail(state.last ? t.common.ago(daysAgo(state.last, today)) : null)}>
          <NoticeText>{k.problems[state.failed!]}</NoticeText>
          {see}
        </Notice>
      );
    case 'codigo':
      return (
        <Notice id="nube" icon="lock" title={n.code} detail={n.codeDetail}>
          <NoticeText>{n.codeText}</NoticeText>
          <Button title={n.seeCode} onPress={() => router.push('/codigo')} />
        </Notice>
      );
  }
}
