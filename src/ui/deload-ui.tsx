// Descarga en pantalla: el aviso de Hoy y Semana (con "Terminar la descarga"), el botón para empezar una a mano
// y el apartado de Ajustes (cada cuánto toca sola y cómo es).
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { getActiveRoutine } from '@/db/routine';
import {
  type DeloadSettings as Settings,
  endDeload,
  getDeloadSettings,
  setDeloadEvery,
  setDeloadMode,
  startDeload,
} from '@/db/deload';
import type { Week } from '@/db/week';
import { DELOAD_EVERY } from '@/domain/deload';
import { localDate } from '@/domain/logging';
import type { Routine } from '@/domain/routine';
import { relativeDay } from '@/domain/week';
import { space, useTheme } from '@/theme';
import { Button, Card, Chip, Txt, SmallButton } from '@/ui/primitives';

/** Aviso de descarga en curso. */
export function DeloadBanner({ week, onChanged }: { week: Week; onChanged: () => void }) {
  const t = useT();
  const k = t.routines.deload;
  const db = useSQLiteContext();
  const d = week.deload;
  if (!d) return null;
  return (
    <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.sm }}>
      <Txt style={{ fontWeight: '600' }}>{d.cycleDays === null ? k.title : k.titleCycle}</Txt>
      <Txt variant="small" muted>
        {d.mode === 'series_peso' ? k.whatLighter : k.what}
        {d.end ? ` ${k.until(relativeDay(d.end, week.today, t))}` : ''}
      </Txt>
      <View style={{ flexDirection: 'row' }}>
        <SmallButton
          title={k.end}
          onPress={async () => {
            await endDeload(db, week.today);
            onChanged();
          }}
        />
      </View>
    </Card>
  );
}

/** Empezar una descarga a mano (si no hay una en curso). */
export function StartDeload({ routine, week, onChanged }: { routine: Routine; week: Week; onChanged: () => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.deload;
  const db = useSQLiteContext();
  if (week.deload) return null;
  return (
    <View style={{ marginTop: space.lg, paddingTop: space.xl, borderTopWidth: 1, borderTopColor: c.line, gap: 14 }}>
      <Txt muted>{k.startNote}</Txt>
      <View style={{ flexDirection: 'row' }}>
        <Button
          title={k.start}
          icon="deload"
          kind="secondary"
          onPress={async () => {
            await startDeload(db, routine, week.today);
            onChanged();
          }}
        />
      </View>
    </View>
  );
}

/** Texto corto de cómo está el ajuste, para la lista de Ajustes. */
export function deloadDetail(s: Settings | null, t: ReturnType<typeof useT>): string {
  const k = t.routines.deload;
  return !s || !s.every ? k.detailNever : k.weeks(s.every);
}

export function DeloadSettings() {
  const c = useTheme();
  const t = useT();
  const k = t.routines.deload;
  const db = useSQLiteContext();
  const [s, setS] = useState<Settings | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      getDeloadSettings(db).then(setS);
    }, [db]),
  );
  if (!s) return null;
  const today = localDate(new Date());
  return (
    <View style={{ gap: space.lg }}>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt style={{ fontWeight: '600' }}>{k.every}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {DELOAD_EVERY.map((n) => (
            <Chip
              key={n}
              label={n ? k.weeks(n) : k.never}
              selected={s.every === n}
              onPress={async () => {
                setS({ ...s, every: n });
                await setDeloadEvery(db, n, today);
              }}
            />
          ))}
        </View>
        <Txt variant="small" muted>
          {k.everyNote}
        </Txt>
      </Card>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt style={{ fontWeight: '600' }}>{k.how}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {(['series', 'series_peso'] as const).map((m) => (
            <Chip
              key={m}
              label={m === 'series' ? k.series : k.seriesWeight}
              selected={s.mode === m}
              onPress={async () => {
                setS({ ...s, mode: m });
                await setDeloadMode(db, m);
              }}
            />
          ))}
        </View>
        <Txt variant="small" muted>
          {k.howNote}
        </Txt>
      </Card>
      <View style={{ gap: space.sm }}>
        <Txt variant="small" style={{ color: c.textFaint }}>
          {notice ?? k.startNote}
        </Txt>
        <View style={{ flexDirection: 'row' }}>
          <SmallButton
            title={k.start}
            onPress={async () => {
              const routine = await getActiveRoutine(db);
              if (!routine) return;
              await startDeload(db, routine, today);
              setNotice(k.started);
            }}
          />
        </View>
      </View>
    </View>
  );
}
