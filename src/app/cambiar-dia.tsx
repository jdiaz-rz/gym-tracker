import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { type Week, borrowExercises, saveWeek } from '@/db/week';
import type { Routine } from '@/domain/routine';
import {
  STATUS_LABEL,
  addDays,
  borrowCandidates,
  moveTo,
  planChanges,
  relativeDay,
  setMark,
  statusOf,
  swapCandidates,
  swapIntoToday,
} from '@/domain/week';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { useWeek } from '@/ui/use-week';

type Step = 'menu' | 'intercambiar' | 'correr' | 'saltar' | 'sumar';

const TITLES: Record<Step, string> = {
  menu: 'Cambiar día',
  intercambiar: 'Intercambiar día',
  correr: 'Correr la semana',
  saltar: 'Saltar hoy',
  sumar: 'Sumar ejercicios',
};

// Cambios de la semana en curso: intercambiar, correr, saltar o sumar ejercicios de otro día.
export default function ChangeDayScreen() {
  const params = useLocalSearchParams<{ paso?: Step; dia?: string }>();
  const c = useTheme();
  const { state } = useWeek();
  const [step, setStep] = useState<Step>(params.paso ?? 'menu');
  const [dayId, setDayId] = useState<string | undefined>(params.dia);

  const go = (s: Step, d?: string) => {
    setStep(s);
    setDayId(d);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl, gap: space.md }]}>
      <Stack.Screen options={{ title: TITLES[step] }} />
      {!state ? (
        <Txt muted>{state === null ? 'No hay una rutina activa.' : 'Cargando…'}</Txt>
      ) : step === 'menu' ? (
        <Menu week={state.week} go={go} />
      ) : step === 'intercambiar' ? (
        <SwapStep {...state} />
      ) : step === 'correr' ? (
        <ShiftStep {...state} dayId={dayId ?? state.week.todayDay?.id} />
      ) : step === 'saltar' ? (
        <SkipStep {...state} />
      ) : dayId ? (
        <BorrowStep {...state} dayId={dayId} />
      ) : (
        <PickBorrowDay {...state} onPick={(d) => setDayId(d)} />
      )}
    </ScrollView>
  );
}

function Menu({ week, go }: { week: Week; go: (s: Step, d?: string) => void }) {
  const locked = week.hasSetsToday;
  const canSwap = swapCandidates(week.plan, week.done, week.today).length > 0;
  const canBorrow = borrowCandidates(week.plan, week.done, week.today).length > 0;
  return (
    <>
      {locked ? (
        <Txt muted>Hoy ya tiene series anotadas, así que el día no se puede mover. Sí puedes sumarle ejercicios.</Txt>
      ) : null}
      <Option
        title="Intercambiar con otro día"
        text="Haz hoy otro día de la semana; el de hoy pasa a la fecha de ese otro."
        disabled={locked || !canSwap}
        note={!locked && !canSwap ? 'No quedan días por hacer esta semana.' : undefined}
        onPress={() => go('intercambiar')}
      />
      <Option
        title="Correr la semana"
        text="El de hoy pasa a mañana y los siguientes se corren un día. El domingo recibe el último."
        disabled={locked}
        onPress={() => go('correr', week.todayDay?.id)}
      />
      <Option
        title="Saltar hoy"
        text="El día queda marcado como saltado esta semana."
        disabled={locked}
        onPress={() => go('saltar')}
      />
      <Option
        title="Hacer un día guardado"
        text="Haz hoy un día que tengas guardado en lugar del de hoy. Solo esta semana."
        disabled={locked}
        onPress={() => router.replace({ pathname: '/usar-dia-guardado', params: { fecha: week.today } })}
      />
      <Option
        title="Sumar ejercicios de otro día"
        text="Agrega al final de hoy ejercicios de un día que quedó sin hacer o que saltaste."
        disabled={!canBorrow}
        note={!canBorrow ? 'No hay días sin hacer ni saltados esta semana.' : undefined}
        onPress={() => go('sumar')}
      />
    </>
  );
}

function SwapStep({ routine, week }: { routine: Routine; week: Week }) {
  const db = useSQLiteContext();
  const candidates = swapCandidates(week.plan, week.done, week.today);
  const current = week.todayDay;
  return (
    <>
      <Txt muted>
        {current
          ? `Elige qué día hacer hoy. ${current.name} pasa a la fecha del que elijas.`
          : 'Elige qué día hacer hoy.'}
      </Txt>
      {candidates.map((p) => (
        <Option
          key={p.dayId}
          title={nameOf(routine, p.dayId)}
          text={describe(p, week)}
          onPress={async () => {
            await saveWeek(db, week.weekStart, swapIntoToday(week.plan, p.dayId, week.today));
            finish();
          }}
        />
      ))}
      {candidates.length === 0 ? <Txt muted>No quedan días por hacer esta semana.</Txt> : null}
    </>
  );
}

function ShiftStep({ routine, week, dayId }: { routine: Routine; week: Week; dayId: string | undefined }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const from = week.plan.find((p) => p.dayId === dayId);
  if (!from || from.date === null) return <Txt muted>Ese día no se puede correr.</Txt>;
  // El día de hoy pasa a mañana; uno que quedó sin hacer pasa a hoy.
  const target = from.date === week.today ? addDays(week.today, 1) : week.today;
  const { plan, dropped } = moveTo(week.plan, from.dayId, target, week.weekStart);
  const changes = planChanges(week.plan, plan).filter((ch) => ch.dayId !== dropped);
  return (
    <>
      <Txt muted>Así queda la semana:</Txt>
      <Card>
        {changes.map((ch, i) => (
          <View
            key={ch.dayId}
            style={{
              padding: space.md,
              gap: 2,
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: c.border,
            }}>
            <Txt style={{ fontWeight: '700' }}>{nameOf(routine, ch.dayId)}</Txt>
            <Txt variant="small" muted>
              {ch.from.date ? capitalize(relativeDay(ch.from.date, week.today)) : 'Sin fecha'} →{' '}
              {relativeDay(ch.to.date!, week.today)}
            </Txt>
          </View>
        ))}
      </Card>
      {dropped ? (
        <Txt style={{ color: c.warning }}>{nameOf(routine, dropped)} ya no cabe esta semana y quedará saltado.</Txt>
      ) : null}
      <Button
        title="Correr la semana"
        onPress={async () => {
          await saveWeek(db, week.weekStart, plan);
          finish();
        }}
      />
    </>
  );
}

function SkipStep({ week }: { week: Week }) {
  const db = useSQLiteContext();
  const day = week.todayDay;
  if (!day) return <Txt muted>Hoy no hay día para saltar.</Txt>;
  return (
    <>
      <Txt muted>{day.name} quedará marcado como saltado esta semana. Puedes deshacerlo desde Hoy.</Txt>
      <Button
        title="Saltar hoy"
        onPress={async () => {
          await saveWeek(db, week.weekStart, setMark(week.plan, day.id, 'saltado'));
          finish();
        }}
      />
    </>
  );
}

function PickBorrowDay({ routine, week, onPick }: { routine: Routine; week: Week; onPick: (dayId: string) => void }) {
  const candidates = borrowCandidates(week.plan, week.done, week.today);
  return (
    <>
      <Txt muted>¿De qué día quieres sumar ejercicios?</Txt>
      {candidates.map((p) => (
        <Option
          key={p.dayId}
          title={nameOf(routine, p.dayId)}
          text={describe(p, week)}
          onPress={() => onPick(p.dayId)}
        />
      ))}
    </>
  );
}

function BorrowStep({ routine, week, dayId }: { routine: Routine; week: Week; dayId: string }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const day = routine.days.find((d) => d.id === dayId);
  const already = new Set(week.extras.map((e) => e.id));
  const available = day?.exercises.filter((e) => !already.has(e.id)) ?? [];
  const [picked, setPicked] = useState<string[]>([]);
  if (!day) return <Txt muted>Ese día no existe.</Txt>;
  if (!week.todayDay) return <Txt muted>Hoy no hay día al que sumar ejercicios.</Txt>;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <>
      <Txt muted>
        Marca los ejercicios de {day.name} que quieres hacer hoy. Se suman al final y ese día queda hecho en parte.
      </Txt>
      <Card>
        {available.map((e, i) => {
          const on = picked.includes(e.id);
          return (
            <Pressable
              key={e.id}
              accessibilityRole="checkbox"
              accessibilityLabel={e.options.map((o) => o.exerciseName).join(' / ')}
              accessibilityState={{ checked: on }}
              onPress={() => toggle(e.id)}
              style={({ pressed }) => ({
                minHeight: touch + 8,
                paddingHorizontal: space.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
                opacity: pressed ? 0.6 : 1,
              })}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: radius.sm,
                  borderWidth: 2,
                  borderColor: on ? c.accent : c.textFaint,
                  backgroundColor: on ? c.accent : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {on ? <Ionicons name="checkmark" size={16} color={c.onAccent} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '700' }}>{e.options.map((o) => o.exerciseName).join(' / ')}</Txt>
                <Txt variant="small" muted>
                  {e.sets} series
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </Card>
      {available.length === 0 ? <Txt muted>Ya sumaste todos los ejercicios de ese día.</Txt> : null}
      <Button
        title={picked.length === 1 ? 'Sumar 1 ejercicio' : `Sumar ${picked.length} ejercicios`}
        disabled={picked.length === 0}
        onPress={async () => {
          // En el orden del día, no en el orden en que se marcaron.
          const ordered = available.filter((e) => picked.includes(e.id)).map((e) => e.id);
          await borrowExercises(db, week, dayId, ordered);
          finish();
        }}
      />
    </>
  );
}

function Option({
  title,
  text,
  note,
  disabled,
  onPress,
}: {
  title: string;
  text: string;
  note?: string;
  disabled?: boolean;
  onPress: () => void;
}): ReactNode {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: disabled ? 0.45 : pressed ? 0.7 : 1 })}>
      <Card style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt style={{ fontWeight: '700' }}>{title}</Txt>
          <Txt variant="small" muted>
            {text}
          </Txt>
          {note ? (
            <Txt variant="small" style={{ color: c.textFaint }}>
              {note}
            </Txt>
          ) : null}
        </View>
        {disabled ? null : <Ionicons name="chevron-forward" size={18} color={c.textFaint} />}
      </Card>
    </Pressable>
  );
}

function nameOf(routine: Routine, dayId: string): string {
  return routine.days.find((d) => d.id === dayId)?.name ?? '';
}

/** "Mañana · Pendiente", "El martes · Sin hacer", "Saltado". */
function describe(p: Week['plan'][number], week: Week): string {
  const status = STATUS_LABEL[statusOf(p, week.done, week.today)];
  if (!p.date) return status;
  const when = relativeDay(p.date, week.today);
  return `${capitalize(when)} · ${status}`;
}

/** Vuelve a Hoy tras aplicar un cambio (aunque la pantalla se haya abierto directo, sin historial). */
function finish() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
