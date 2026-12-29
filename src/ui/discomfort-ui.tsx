// Piezas comunes de las molestias: textos, elegir del 1 al 10 y elegir una fecha.
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import type { Body } from '@/db/discomfort';
import type { Discomfort, ExerciseFlag, Indication } from '@/domain/discomfort';
import { loadText, longDate } from '@/domain/logging';
import { addDays } from '@/domain/week';
import { radius, space, useTheme } from '@/theme';
import { Txt, IconButton } from '@/ui/primitives';
import { Chip } from '@/ui/segments';

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const PER_ROW = 5;

const capText = (i: Extract<Indication, { kind: 'tope' }>, t: Dict) => `${loadText(i.maxKg, i.unit, t)} ${i.unit}`;

/** Aviso corto de un ejercicio, para la lista de Hoy: lo del profesional va primero. */
export function flagLine(flag: ExerciseFlag, t: Dict): string {
  const k = t.discomfort;
  return [
    flag.stop ? k.indication.stop : null,
    ...flag.discomforts.map((d) => k.line(k.part(d.part, d.side), d.level)),
    flag.cap ? k.indication.capLine(capText(flag.cap, t)) : null,
    flag.partial && !flag.stop ? k.indication.partialShort(t.labels.muscles[flag.partial.muscle]) : null,
  ]
    .filter((x) => x !== null)
    .join(', ');
}

export function indicationText(i: Indication, t: Dict): string {
  const k = t.discomfort.indication;
  switch (i.kind) {
    case 'no_musculo':
      return k.noMuscle(t.labels.muscles[i.muscle]);
    case 'no_ejercicio':
      return k.noExercise(i.exerciseName);
    case 'tope':
      return k.cap(i.exerciseName, capText(i, t));
    default:
      return i.text;
  }
}

/** Resumen para la lista de Ajustes. */
export function discomfortDetail(body: Body | null, t: Dict): string {
  if (!body) return '';
  return t.discomfort.summary(body.discomforts.length, body.indications.length) || t.discomfort.none;
}

/** Lo activo en una frase, para las instrucciones de la IA (solo si la persona lo pide). */
export function bodyForAi(body: Body, t: Dict): string {
  const k = t.discomfort;
  const pro = body.indications.map((i) => {
    switch (i.kind) {
      case 'no_musculo':
        return k.ai.noMuscle(t.labels.muscles[i.muscle]);
      case 'no_ejercicio':
        return k.ai.noExercise(i.exerciseName);
      case 'tope':
        return k.ai.cap(i.exerciseName, capText(i, t));
      default:
        return i.text;
    }
  });
  return [
    ...body.discomforts.map((d) => k.line(k.part(d.part, d.side), d.level)),
    ...(pro.length ? [k.ai.pro(pro.join(', '))] : []),
  ].join('; ');
}

/** «Rodilla derecha» y a la derecha «4/10». */
export function LevelLine({ item, small }: { item: Discomfort; small?: boolean }) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
      <Txt variant={small ? 'body' : 'subheading'} style={{ flex: 1, fontWeight: '600' }}>
        {t.discomfort.part(item.part, item.side)}
      </Txt>
      <Txt variant="subheading">{`${item.level}/10`}</Txt>
    </View>
  );
}

export function LevelPicker({
  value,
  onChange,
  options = LEVELS,
}: {
  value: number | null;
  onChange: (n: number) => void;
  options?: number[];
}) {
  const c = useTheme();
  const rows = options.length > PER_ROW ? [options.slice(0, PER_ROW), options.slice(PER_ROW)] : [options];
  return (
    <View style={{ gap: space.sm }}>
      {rows.map((row) => (
        <View key={row[0]} style={{ flexDirection: 'row', gap: space.sm }}>
          {row.map((n) => (
            <View key={n} style={{ flex: 1, maxWidth: 76 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: n === value }}
                onPress={() => onChange(n)}
                style={({ pressed }) => ({
                  height: 60,
                  borderRadius: radius.md,
                  backgroundColor:
                    n === value ? c.warning : value !== null && n < value ? c.tone('#4A3A1A') : c.surfaceRaised,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.75 : 1,
                })}>
                <Txt
                  variant="number"
                  style={{ fontSize: 22, lineHeight: 26, color: n === value ? c.background : c.text }}>
                  {n}
                </Txt>
              </Pressable>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Fecha con flechas de un día y botones rápidos. Sin fecha (null), las flechas parten de `base`. */
export function DayPicker({
  value,
  base,
  min,
  max,
  emptyLabel,
  quick,
  onChange,
}: {
  value: string | null;
  base: string;
  min?: string;
  max?: string;
  emptyLabel?: string;
  quick: { label: string; value: string | null }[];
  onChange: (date: string | null) => void;
}) {
  const t = useT();
  const k = t.discomfort.form;
  const move = (n: number) => {
    const next = addDays(value ?? base, n);
    if ((min === undefined || next >= min) && (max === undefined || next <= max)) onChange(next);
  };
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <IconButton filled icon="previous" label={k.dayBefore} onPress={() => move(-1)} />
        <Txt style={{ flex: 1, textAlign: 'center', fontWeight: '600' }}>
          {value === null ? emptyLabel : longDate(value, t)}
        </Txt>
        <IconButton filled icon="forward" label={k.dayAfter} onPress={() => move(1)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {quick.map((q) => (
          <Chip key={q.label} label={q.label} selected={q.value === value} onPress={() => onChange(q.value)} />
        ))}
      </View>
    </View>
  );
}
