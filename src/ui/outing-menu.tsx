// Lo que se abre al sostener una salida en una lista: corregirla, pasarla a otro deporte o borrarla.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { deleteOuting, updateOuting } from '@/db/outings';
import { capitalize, longDate } from '@/domain/logging';
import { type Outing, distanceText, durationText } from '@/domain/outings';
import { OUTING_SPORTS } from '@/domain/sports';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { HoldMenu } from '@/ui/hold-menu';
import { MenuRow, TextButton } from '@/ui/pieces';
import { syncReminders } from '@/ui/plan-reminders';
import { Txt } from '@/ui/primitives';

export function OutingMenu({
  outing,
  onChanged,
  onClose,
}: {
  outing: Outing;
  onChanged: () => void;
  onClose: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.sports.held;
  const f = t.sports.form;
  const [step, setStep] = useState<'menu' | 'deporte' | 'borrar'>('menu');
  const [busy, setBusy] = useState(false);
  const run = async (change: () => Promise<void>) => {
    setBusy(true);
    await change();
    syncReminders(db);
    onClose();
    onChanged();
  };
  const time = durationText(outing.durationSec);
  return (
    <HoldMenu
      title={capitalize(longDate(outing.date, t))}
      note={outing.distanceM === null ? time : `${distanceText(outing.distanceM, t)}, ${time}`}
      onClose={() => (step === 'menu' ? onClose() : setStep('menu'))}
      actions={[
        {
          icon: 'edit',
          title: k.correct,
          onPress: () => {
            onClose();
            router.push({ pathname: '/salida', params: { id: outing.id } });
          },
        },
        { icon: 'swapDay', title: k.sport, onPress: () => setStep('deporte') },
        { icon: 'trash', title: k.remove, onPress: () => setStep('borrar') },
      ]}>
      {step === 'deporte' ? (
        <>
          {OUTING_SPORTS.filter((s) => s.id !== outing.sport).map((s, i) => (
            <MenuRow
              key={s.id}
              first={i === 0}
              icon={s.icon}
              title={k.moveTo(t.sports.names[s.id])}
              disabled={busy}
              onPress={() =>
                run(() => updateOuting(db, outing.id, s.id, { ...outing, climbM: s.climb ? outing.climbM : null }))
              }
            />
          ))}
          <Txt variant="small" muted style={{ marginTop: space.sm }}>
            {outing.climbM === null ? k.sportNote : `${k.sportNote} ${k.losesClimb}`}
          </Txt>
          <TextButton title={t.common.cancel} onPress={() => setStep('menu')} />
        </>
      ) : step === 'borrar' ? (
        <View style={{ marginTop: space.xs }}>
          <Confirm
            text={f.removeAsk}
            note={f.removeNote}
            yes={f.removeYes}
            busy={busy}
            onYes={() => run(() => deleteOuting(db, outing.id))}
            onNo={() => setStep('menu')}
          />
        </View>
      ) : undefined}
    </HoldMenu>
  );
}
