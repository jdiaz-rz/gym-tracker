// «¿Desde cuándo?»: usar otra rutina desde el lunes o desde hoy, y cómo quedan esta semana y la próxima.
import { useState } from 'react';
import { View } from 'react-native';

import type { From } from '@/db/routines';
import { type Routine, WEEKDAYS } from '@/domain/routine';
import { addDays, weekStartOf, weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { ZoneContext, radius, space, useTheme } from '@/theme';
import { TextButton } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';

/** Día del mes en que empieza la próxima semana. */
export const nextMondayDay = (today: string) => Number(addDays(weekStartOf(today), 7).slice(8));

export function RoutineWhen({
  current,
  next,
  today,
  rotating,
  busy,
  onUse,
  onCancel,
}: {
  current: Routine | null;
  next: Routine | null;
  today: string;
  /** Hay un turno de rutinas andando: elegir una a mano lo apaga. */
  rotating: boolean;
  busy: boolean;
  onUse: (from: From) => void;
  onCancel: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.list;
  const [from, setFrom] = useState<From>('proximo_lunes');
  const fromToday = from === 'esta_semana';
  // Una rutina en orden no tiene días fijos: no hay semana que dibujar.
  const weekly = current?.mode !== 'ciclo' && next?.mode !== 'ciclo';
  const has = (r: Routine | null, w: number) => !!r?.days.some((d) => d.weekday === w);
  const weeks = [
    { label: k.thisWeek, newFrom: fromToday ? weekdayOfDate(today) : 8 },
    { label: k.theNext, newFrom: 1 },
  ];
  return (
    <View style={{ padding: space.lg, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.panel }}>
      <Txt accessibilityRole="header" variant="subheading" style={{ marginBottom: space.md }}>
        {k.when}
      </Txt>
      <ZoneContext value="panel">
        <Segments
          options={[
            { value: 'proximo_lunes', label: k.onNextMonday },
            { value: 'esta_semana', label: k.onToday },
          ]}
          value={from}
          onChange={(v) => setFrom(v as From)}
        />
        {weekly ? (
          <View
            style={{ marginTop: space.lg, gap: 6 }}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            {weeks.map(({ label, newFrom }) => (
              <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Txt muted style={{ width: 84, fontSize: 13, lineHeight: 18 }}>
                  {label}
                </Txt>
                <View style={{ flex: 1, flexDirection: 'row', gap: space.xs }}>
                  {WEEKDAYS.map((w, i) => {
                    const isNew = w >= newFrom;
                    const on = has(isNew ? next : current, w);
                    return (
                      <DayCell
                        key={w}
                        letter={t.common.weekdayInitials[i]}
                        color={on ? (isNew ? c.accentBright : c.tone('#5A5A5A')) : c.tone('#161616')}
                        on={on}
                        height={30}
                      />
                    );
                  })}
                </View>
              </View>
            ))}
            <View style={{ marginTop: space.xs, flexDirection: 'row', gap: 14 }}>
              <Legend color={c.tone('#5A5A5A')} text={k.theOneNow} />
              <Legend color={c.accentBright} text={k.theNewOne} />
            </View>
          </View>
        ) : null}
        <Txt variant="small" style={{ marginTop: 14, color: c.textSoft }}>
          {fromToday ? k.todayNote : k.mondayNote(nextMondayDay(today))}
        </Txt>
        {rotating ? (
          <Txt variant="small" style={{ marginTop: space.sm, color: c.warning }}>
            {t.routines.rotation.stopsRotation}
          </Txt>
        ) : null}
        <View style={{ marginTop: 14, marginBottom: -space.sm, gap: 2 }}>
          <Button
            title={fromToday ? k.useToday : k.useMonday(nextMondayDay(today))}
            disabled={busy}
            onPress={() => onUse(from)}
          />
          <TextButton title={t.common.cancel} onPress={onCancel} />
        </View>
      </ZoneContext>
    </View>
  );
}

/** Un día de la semana en una tira: su letra, encendida si se entrena. */
export function DayCell({ letter, color, on, height }: { letter: string; color: string; on: boolean; height: number }) {
  const c = useTheme();
  return (
    <View
      style={{
        flex: 1,
        height,
        borderRadius: radius.sm - 2,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Txt
        style={{ fontSize: 13, lineHeight: 17, fontWeight: '600', color: on ? c.tone('#FFFFFF') : c.tone('#7A7A7A') }}>
        {letter}
      </Txt>
    </View>
  );
}

function Legend({ color, text }: { color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} />
      <Txt muted style={{ fontSize: 13, lineHeight: 18 }}>
        {text}
      </Txt>
    </View>
  );
}
