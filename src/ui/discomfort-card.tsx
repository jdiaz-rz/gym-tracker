// En la hoja de un ejercicio: por qué hay que cuidarse y qué hacer (cambiarlo, saltarlo o decir que no molesta).
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type Body, setOverride } from '@/db/discomfort';
import type { Exercise } from '@/domain/catalog';
import { type Discomfort, adviceFor, alternatives, seeProfessional } from '@/domain/discomfort';
import type { Picked } from '@/domain/today';
import { loadText, localDate, shortDate } from '@/domain/logging';
import { space, useTheme } from '@/theme';
import { LevelLine } from '@/ui/discomfort-ui';
import { Icon } from '@/ui/icon';
import { LevelBar, TextButton } from '@/ui/pieces';
import { Card, Txt, SmallButton } from '@/ui/primitives';
import { Chip } from '@/ui/segments';

const MAX_SWAPS = 8;

export function DiscomfortCard({
  exercise,
  body,
  assisted,
  onSwap,
  onSkip,
  onChanged,
}: {
  exercise: Exercise;
  body: Body;
  /** Máquina asistida: cuidarse es ponerle más ayuda, no menos peso. */
  assisted: boolean;
  /** Cambiarlo solo hoy; sin esto (ya hay series), no se ofrece. */
  onSwap?: (e: Picked) => void;
  /** Quitarlo de hoy; sin esto (ya hay series o es el único), no se ofrece. */
  onSkip?: () => void;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.discomfort;
  const [swapping, setSwapping] = useState(false);
  // La que se acaba de descartar en este ejercicio, por si fue sin querer.
  const [off, setOff] = useState<Discomfort | null>(null);
  const flag = body.flags[exercise.id];
  const undo = off ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Txt variant="small" style={{ flex: 1, color: c.textSoft }}>
        {k.sheet.notThisDone}
      </Txt>
      <SmallButton
        title={t.today.screen.undo}
        onPress={async () => {
          await setOverride(db, off.id, exercise.id, null);
          setOff(null);
          onChanged();
        }}
      />
    </View>
  ) : null;
  if (!flag) return undo ? <Card style={{ marginTop: 14, padding: space.lg }}>{undo}</Card> : null;

  const today = localDate(new Date());
  const { stop, partial, cap, level } = flag;
  const advice = level === null ? null : adviceFor(level);
  const act = stop !== null || (advice !== null && advice !== 'mantener');
  const options = swapping ? alternatives(exercise, body.exercises, body, today).slice(0, MAX_SWAPS) : [];
  const pro = flag.discomforts.map((d) => seeProfessional(d, today)).find((x) => x === 'larga');

  return (
    <Card style={{ marginTop: 14, padding: space.lg, gap: space.md, borderWidth: 1.5, borderColor: c.warning }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="urgent" size={28} color={c.warning} mono />
        <Txt variant="subheading" style={{ flex: 1, color: c.warning }}>
          {k.sheet.title}
        </Txt>
      </View>
      {stop ? (
        <Txt style={{ fontWeight: '600' }}>
          {k.indication.stop}
          {stop.until ? `, ${k.indication.untilDate(shortDate(stop.until, t))}` : ''}
        </Txt>
      ) : null}
      {cap ? (
        <Txt style={{ fontWeight: '600' }}>
          {k.indication.capLine(`${loadText(cap.maxKg, cap.unit, t)} ${cap.unit}`)}
        </Txt>
      ) : null}
      {partial && !stop ? <Txt variant="small">{k.indication.partial(t.labels.muscles[partial.muscle])}</Txt> : null}
      {flag.discomforts.map((d) => (
        <View key={d.id} style={{ gap: space.sm }}>
          <LevelLine small item={d} />
          <LevelBar level={d.level} />
        </View>
      ))}
      {advice && !stop ? (
        <Txt variant="small" style={{ color: c.textSoft }}>
          {assisted && advice !== 'evitar' ? t.assisted.advice[advice] : k.advice[advice]}
        </Txt>
      ) : null}
      {pro ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {k.seePro[pro]}
        </Txt>
      ) : null}
      {act && (onSwap || onSkip) ? (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {onSwap ? <SmallButton grow title={k.sheet.swap} onPress={() => setSwapping((v) => !v)} /> : null}
          {onSkip ? <SmallButton grow title={k.sheet.skip} onPress={onSkip} /> : null}
        </View>
      ) : null}
      {swapping && onSwap ? (
        <View style={{ gap: space.sm }}>
          <Txt variant="small" muted>
            {options.length ? k.sheet.swapFor : k.sheet.noSwap}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {options.map((e) => (
              <Chip key={e.id} label={e.name} onPress={() => onSwap({ id: e.id, name: e.name, timed: e.timed })} />
            ))}
          </View>
        </View>
      ) : null}
      {undo}
      {flag.discomforts.length ? (
        <View style={{ marginTop: -6, marginBottom: -space.sm }}>
          {flag.discomforts.map((d) => (
            <TextButton
              key={d.id}
              small
              // Con varias hay que decir cuál.
              title={
                flag.discomforts.length > 1
                  ? `${k.sheet.notThis}: ${k.part(d.part, d.side).toLowerCase()}`
                  : k.sheet.notThis
              }
              onPress={async () => {
                await setOverride(db, d.id, exercise.id, false);
                setOff(d);
                onChanged();
              }}
            />
          ))}
        </View>
      ) : null}
    </Card>
  );
}
