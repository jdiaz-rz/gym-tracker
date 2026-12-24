// Descarga en pantalla: el aviso de Hoy y Semana (con "Terminar la descarga"), el botón para empezar una a mano
// y el apartado de Ajustes (cada cuánto toca sola y cómo es).
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import {
  type DeloadSettings as Settings,
  endDeload,
  getDeloadSettings,
  resumeDeload,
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
import { Button, Card, Txt } from '@/ui/primitives';
import { Icon } from '@/ui/icon';
import { UndoLine } from '@/ui/undo-line';
import { LinkRow } from '@/ui/rows';
import { Choice } from '@/ui/setting-rows';

/** Aviso de descarga en curso. */
export function DeloadBanner({ week, onChanged }: { week: Week; onChanged: () => void }) {
  const t = useT();
  const k = t.routines.deload;
  const db = useSQLiteContext();
  /** La que se acaba de terminar, por si fue sin querer. */
  const [ended, setEnded] = useState<Week['deload']>(null);
  const d = week.deload;
  if (!d) {
    if (!ended) return null;
    return (
      <UndoLine
        style={{ marginTop: space.md }}
        text={k.ended}
        onUndo={async () => {
          await resumeDeload(db, ended);
          setEnded(null);
          onChanged();
        }}
      />
    );
  }
  return (
    <Card style={{ marginTop: 18, padding: space.lg, gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name="deload" size={34} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
            {d.cycleDays === null ? k.title : k.titleCycle}
          </Txt>
          <Txt variant="small" muted>
            {d.mode === 'series_peso' ? k.whatLighter : k.what}
            {d.end ? ` ${k.until(relativeDay(d.end, week.today, t))}` : ''}
          </Txt>
        </View>
      </View>
      <Button
        title={k.end}
        kind="secondary"
        onPress={async () => {
          await endDeload(db, week.today);
          setEnded(d);
          onChanged();
        }}
      />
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
  );
}

/** Texto corto de cómo está el ajuste, para la lista de Ajustes. */
export function deloadDetail(s: Settings | null, t: ReturnType<typeof useT>): string {
  const k = t.routines.deload;
  return !s || !s.every ? k.detailNever : k.weeks(s.every);
}

const MODES = ['series', 'series_peso'] as const;

export function DeloadSettings() {
  const t = useT();
  const k = t.routines.deload;
  const db = useSQLiteContext();
  const [s, setS] = useState<Settings | null>(null);
  useFocusEffect(
    useCallback(() => {
      getDeloadSettings(db).then(setS);
    }, [db]),
  );
  if (!s) return null;
  const today = localDate(new Date());
  const chooseEvery = async (n: number) => {
    setS({ ...s, every: n });
    await setDeloadEvery(db, n, today);
  };
  return (
    <View style={{ gap: space.sm }}>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt variant="subheading">{k.every}</Txt>
        <View style={{ gap: space.sm }}>
          <Choice center minHeight={52} selected={!s.every} onPress={() => chooseEvery(0)}>
            {(ink) => <Txt style={{ fontWeight: '600', color: ink.text }}>{k.never}</Txt>}
          </Choice>
          {[DELOAD_EVERY.slice(1, 4), DELOAD_EVERY.slice(4)].map((row) => (
            <View key={row[0]} style={{ flexDirection: 'row', gap: space.sm }}>
              {row.map((n) => (
                <View key={n} style={{ flex: 1 }}>
                  <Choice
                    center
                    minHeight={72}
                    label={k.weeks(n)}
                    selected={s.every === n}
                    onPress={() => chooseEvery(n)}>
                    {(ink) => (
                      <>
                        <Txt variant="number" style={{ fontSize: 26, lineHeight: 29, color: ink.text }}>
                          {n}
                        </Txt>
                        <Txt style={{ fontSize: 13, lineHeight: 18, color: ink.soft }}>{k.weeksUnit}</Txt>
                      </>
                    )}
                  </Choice>
                </View>
              ))}
            </View>
          ))}
        </View>
        <Txt variant="small" muted>
          {k.everyNote}
        </Txt>
      </Card>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt variant="subheading">{k.how}</Txt>
        <View style={{ gap: space.sm }}>
          {MODES.map((m) => (
            <Choice
              key={m}
              selected={s.mode === m}
              onPress={async () => {
                setS({ ...s, mode: m });
                await setDeloadMode(db, m);
              }}>
              {(ink) => (
                <View style={{ gap: 3 }}>
                  <Txt variant="subheading" style={{ color: ink.text }}>
                    {m === 'series' ? k.series : k.seriesWeight}
                  </Txt>
                  <Txt variant="small" style={{ color: ink.soft }}>
                    {m === 'series' ? k.seriesHint : k.seriesWeightHint}
                  </Txt>
                </View>
              )}
            </Choice>
          ))}
        </View>
        <Txt variant="small" muted>
          {k.howNote}
        </Txt>
      </Card>
      <LinkRow plain strong title={k.inWeek} onPress={() => router.dismissTo('/semana')} />
    </View>
  );
}
