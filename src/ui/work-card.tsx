// «Esta semana» en el cuerpo de Progreso: cada músculo con una barra por serie y, al abrirlo, sus últimas semanas.
import { Pressable, View } from 'react-native';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { dayMonth } from '@/domain/logging';
import { type MuscleWeek, SHOWN_WEEKS, type Works, fewSets, readingOf, totalOf } from '@/domain/muscle-work';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Half } from '@/ui/muscle-card';
import { Card, Txt } from '@/ui/primitives';

/** Series contadas, con las de apoyo a la mitad (9,5). El promedio va sin decimales. */
const count = (n: number, t: Dict) => String(Math.round(n * 2) / 2).replace('.', t.common.decimal);

export const weekName = (weeks: MuscleWeek[], at: number, t: Dict) =>
  at === weeks.length - 1 ? t.sports.log.week : t.sports.progress.weekOf(dayMonth(weeks[at].monday, t));

type Props = {
  weeks: MuscleWeek[];
  /** La semana que se ve. */
  at: number;
  /** Lo que pide la rutina esta semana. */
  planned: Works | null;
  /** Hay una molestia o indicación: no se sugiere hacer más. */
  hurt: boolean;
  onWeek: (monday: string) => void;
  onExercises: (muscle: Muscle) => void;
};

/** Todos los músculos con series o que pide la rutina, del que más tiene al que menos. */
export function WorkList({
  left,
  first,
  open,
  onOpen,
  ...props
}: Props & {
  /** Entrenos que faltan esta semana. */
  left: number;
  /** El que se tocó en el cuerpo: va de primero, para no tener que buscarlo. */
  first: Muscle | null;
  open: Muscle | null;
  onOpen: (muscle: Muscle | null) => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.body3d;
  const { weeks, at } = props;
  const { work } = weeks[at];
  const current = at === weeks.length - 1;
  const planned = current ? props.planned : null;
  const need = (m: Muscle) => (planned ? totalOf(planned[m]) : 0);
  const size = (m: Muscle) => (m === first ? Infinity : Math.max(totalOf(work[m]), need(m) / 100));
  const rows = MUSCLES.filter((m) => size(m) > 0 || m === open).sort((a, b) => size(b) - size(a));
  const rest = MUSCLES.filter((m) => !rows.includes(m));
  // Las series que se hicieron, sin repetir las que cuentan para varios músculos.
  const all = (w: Works) => MUSCLES.reduce((n, m) => n + w[m].direct, 0);
  const done = all(work);
  const asked = planned ? all(planned) : 0;
  return (
    <Card style={{ marginTop: space.sm, paddingHorizontal: space.lg, paddingTop: 18, paddingBottom: space.lg }}>
      <View style={{ paddingBottom: 14 }}>
        <Txt variant="number" style={{ fontSize: 30, lineHeight: 36 }}>
          {done}
          <Txt style={{ fontWeight: '600' }}>{` ${asked ? k.ofAll(String(asked)) : k.setsWord(done)}`}</Txt>
        </Txt>
        <Txt variant="small" muted>
          {weekName(weeks, at, t)}
          {current && left ? `. ${k.left(left)}` : ''}
        </Txt>
      </View>
      {rows.map((m) => (
        <MuscleRow
          key={m}
          muscle={m}
          open={m === open}
          onToggle={() => onOpen(m === open ? null : m)}
          {...props}
          planned={planned}
        />
      ))}
      <Txt
        variant="small"
        muted
        style={{
          paddingTop: rows.length ? 14 : 0,
          borderTopWidth: rows.length ? 1 : 0,
          borderTopColor: c.border,
        }}>
        {rest.length ? `${k.noSets(rest.map((m) => t.labels.muscles[m]).join(', '))}\n\n` : ''}
        {k.howCounted}
      </Txt>
    </Card>
  );
}

function MuscleRow({
  muscle,
  open,
  onToggle,
  weeks,
  at,
  planned,
  hurt,
  onWeek,
  onExercises,
}: Props & { muscle: Muscle; open: boolean; onToggle: () => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.body3d;
  const week = weeks[at];
  const { direct, support } = week.work[muscle];
  const total = direct + support / 2;
  const reading = readingOf(weeks, at, muscle, planned);
  const of = reading?.kind === 'rutina' ? reading.of : 0;
  const side = of ? ` ${k.ofPlan('', count(of, t)).trim()}` : ` ${k.setsWord(total)}`;
  const phrase =
    reading === null || reading.kind === 'rutina'
      ? null
      : reading.kind === 'curso'
        ? k.usual(Math.round(reading.usual))
        : reading.kind === 'cerrada'
          ? `${k.than[reading.than]} ${k.usual(Math.round(reading.usual))}`
          : k[reading.kind];
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${t.labels.muscles[muscle]}, ${of ? k.ofPlan(count(total, t), count(of, t)) : k.sets(direct, support)}`}
        onPress={onToggle}
        style={({ pressed }) => ({ minHeight: 72, paddingVertical: 14, gap: 10, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt variant="subheading" style={{ flex: 1 }}>
            {t.labels.muscles[muscle]}
          </Txt>
          <Txt muted>
            <Txt style={{ fontWeight: '600' }}>{count(total, t)}</Txt>
            {side}
          </Txt>
          <Icon name={open ? 'up' : 'down'} size={18} color={c.textMuted} mono />
        </View>
        <SetBar done={total} of={of} />
      </Pressable>
      {open ? (
        <View style={{ paddingBottom: 18, gap: 14 }}>
          {support ? (
            <Txt variant="small" muted style={{ marginTop: -space.xs }}>
              {k.countAs(k.sets(direct, support), count(total, t))}
            </Txt>
          ) : null}
          {phrase ? <Txt style={{ color: c.textSoft }}>{phrase}</Txt> : null}
          {fewSets(week, muscle) && !hurt ? (
            <Txt variant="small" muted>
              {k.few}
            </Txt>
          ) : null}
          <EightWeeks muscle={muscle} weeks={weeks} at={at} of={of} onWeek={onWeek} />
          <Txt variant="small" muted>
            {k.chart}
            {of ? ` ${k.planLine(count(of, t))}` : ''}
          </Txt>
          {(week.exercises[muscle] ?? []).map((e) => (
            <View key={e.name} style={{ flexDirection: 'row', gap: space.md }}>
              <Txt style={{ flex: 1 }}>{e.name}</Txt>
              <Txt muted>{k.sets(e.sets, 0)}</Txt>
            </View>
          ))}
          <View style={{ flexDirection: 'row' }}>
            <Half title={k.exercises} label={k.exercisesLabel} onPress={() => onExercises(muscle)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Con más que estas no se distinguiría una serie de otra: va una sola barra. */
const MANY = 30;

/** Un cuadrito por serie; los que faltan para lo que pide la rutina, en gris. */
function SetBar({ done, of }: { done: number; of: number }) {
  const c = useTheme();
  const boxes = Math.max(1, Math.ceil(Math.max(done, of)));
  const each = boxes > MANY ? 1 : boxes;
  // Sin rutina con qué comparar, los cuadritos no llenan todo el ancho: se ven más los que más tienen.
  const empty = of ? 0 : Math.max(0, 12 - each);
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {Array.from({ length: each + empty }, (_, i) => {
        const full = boxes > MANY ? (of ? Math.min(1, done / of) : 1) : Math.min(1, Math.max(0, done - i));
        return (
          <View
            key={i}
            style={{
              flex: 1,
              height: 10,
              borderRadius: 3,
              overflow: 'hidden',
              backgroundColor: i < each ? c.tone('#2A2A2A') : 'transparent',
            }}>
            <View style={{ width: `${full * 100}%`, height: '100%', backgroundColor: c.accentBright }} />
          </View>
        );
      })}
    </View>
  );
}

const TALL = 82;

function EightWeeks({
  muscle,
  weeks,
  at,
  of,
  onWeek,
}: Pick<Props, 'weeks' | 'at' | 'onWeek'> & { muscle: Muscle; of: number }) {
  const c = useTheme();
  const t = useT();
  const shown = weeks.slice(-SHOWN_WEEKS);
  const skipped = weeks.length - shown.length;
  const values = shown.map((w) => totalOf(w.work[muscle]));
  const top = Math.max(1, of, ...values);
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {of ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: TALL - (of / top) * TALL,
            borderTopWidth: 1,
            borderStyle: 'dashed',
            borderColor: c.textMuted,
          }}
        />
      ) : null}
      {shown.map((w, i) => {
        const on = skipped + i === at;
        const height = values[i] ? Math.max(24, (values[i] / top) * TALL) : 3;
        return (
          <Pressable
            key={w.monday}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${weekName(weeks, skipped + i, t)}: ${t.body3d.sets(w.work[muscle].direct, w.work[muscle].support)}`}
            onPress={() => onWeek(w.monday)}
            style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ width: '100%', height: TALL, justifyContent: 'flex-end' }}>
              <View
                style={{
                  height,
                  borderRadius: values[i] ? 6 : 2,
                  paddingTop: 3,
                  alignItems: 'center',
                  backgroundColor: on ? c.accentBright : c.tone('#4A4A4A'),
                }}>
                {values[i] ? (
                  <Txt
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{ fontSize: 13, lineHeight: 18, fontWeight: '600', color: on ? c.onAccent : c.text }}>
                    {count(values[i], t)}
                  </Txt>
                ) : null}
              </View>
            </View>
            <Txt
              style={{ marginTop: 5, fontSize: 13, color: on ? c.text : c.textMuted, fontWeight: on ? '600' : '400' }}>
              {Number(w.monday.slice(8))}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
