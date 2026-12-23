// En la hoja de un ejercicio: por qué hay que cuidarse y qué hacer (cambiarlo, saltarlo o decir que no molesta).
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { type Body, setOverride } from '@/db/discomfort';
import type { Exercise } from '@/domain/catalog';
import { adviceFor, alternatives, seeProfessional } from '@/domain/discomfort';
import { loadText, localDate, shortDate } from '@/domain/logging';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Card, Chip, Txt, SmallButton } from '@/ui/primitives';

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
  onSwap?: (e: { id: string; name: string }) => void;
  /** Quitarlo de hoy; sin esto (ya hay series o es el único), no se ofrece. */
  onSkip?: () => void;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.discomfort;
  const [swapping, setSwapping] = useState(false);
  const flag = body.flags[exercise.id];
  if (!flag) return null;

  const today = localDate(new Date());
  const { stop, partial, cap, level } = flag;
  const advice = level === null ? null : adviceFor(level);
  const act = stop !== null || (advice !== null && advice !== 'mantener');
  const options = swapping ? alternatives(exercise, body.exercises, body, today).slice(0, MAX_SWAPS) : [];
  const pro = flag.discomforts.map((d) => seeProfessional(d, today)).find((x) => x === 'larga');

  return (
    <Card style={{ marginTop: space.md, padding: space.lg, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="urgent" size={24} color={c.warning} mono />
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
        <View key={d.id} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>
          <Txt style={{ fontWeight: '600', flexGrow: 1 }}>{k.line(k.part(d.part, d.side), d.level)}</Txt>
          <SmallButton
            title={k.sheet.notThis}
            onPress={() => setOverride(db, d.id, exercise.id, false).then(onChanged)}
          />
        </View>
      ))}
      {advice && !stop ? (
        <Txt variant="small">{assisted && advice !== 'evitar' ? t.assisted.advice[advice] : k.advice[advice]}</Txt>
      ) : null}
      {pro ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {k.seePro[pro]}
        </Txt>
      ) : null}
      {act && (onSwap || onSkip) ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {onSwap ? <SmallButton title={k.sheet.swap} onPress={() => setSwapping((v) => !v)} /> : null}
          {onSkip ? <SmallButton title={k.sheet.skip} onPress={onSkip} /> : null}
        </View>
      ) : null}
      {swapping && onSwap ? (
        <View style={{ gap: space.sm }}>
          <Txt variant="small" muted>
            {options.length ? k.sheet.swapFor : k.sheet.noSwap}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {options.map((e) => (
              <Chip key={e.id} label={e.name} onPress={() => onSwap({ id: e.id, name: e.name })} />
            ))}
          </View>
        </View>
      ) : null}
    </Card>
  );
}
