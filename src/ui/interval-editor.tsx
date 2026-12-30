// Los renglones para armar unos intervalos: cada tramo con sus botones, y los que se repiten por tiempo o por distancia.
import { View } from 'react-native';

import { type Intervals, MAX_REPS, legAmount, meters, minutes, stepAmount } from '@/domain/intervals';
import type { PlanAmount } from '@/domain/outing-plan';
import type { OutingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { Segments } from '@/ui/segments';
import { RowsCard } from '@/ui/setting-rows';
import { Stepper } from '@/ui/stepper';

type Measure = 'tiempo' | 'distancia';

/** Con qué empieza un tramo al cambiar cómo se mide. En bici las distancias son más largas. */
const FIRST = { fast: { min: 1, m: 400 }, easy: { min: 1.5, m: 200 } };
const BIKE = 4;

/** Calentar y el final van de a un minuto, y por debajo de uno se quitan. */
function stepEnd(v: PlanAmount | null, by: 1 | -1): PlanAmount | null {
  if (!v) return by > 0 ? minutes(1) : null;
  if (v.distanceM !== null) return by < 0 && v.distanceM <= 100 ? null : stepAmount(v, by);
  if (by < 0 && v.durationSec <= 60) return null;
  return minutes(Math.max(1, Math.min(120, v.durationSec / 60 + by)));
}

export function IntervalEditor({
  plan,
  sport,
  onChange,
}: {
  plan: Intervals;
  sport: Pick<OutingSport, 'speed'>;
  onChange: (plan: Intervals) => void;
}) {
  const t = useT();
  const k = t.intervals;
  const reps = (by: number) => onChange({ ...plan, reps: Math.min(MAX_REPS, Math.max(1, plan.reps + by)) });
  const end = (part: 'warm' | 'cool', label: string) => {
    const amount = plan[part];
    return (
      <View style={{ paddingVertical: 13 }}>
        <Stepper
          layout="big"
          label={label}
          value={amount ? legAmount(amount, t) : k.none}
          faint={!amount}
          onMinus={() => onChange({ ...plan, [part]: stepEnd(amount, -1) })}
          onPlus={() => onChange({ ...plan, [part]: stepEnd(amount, 1) })}
        />
      </View>
    );
  };
  const repeated = (part: 'fast' | 'easy', label: string) => {
    const amount = plan[part];
    const how: Measure = amount.distanceM === null ? 'tiempo' : 'distancia';
    const { min, m } = FIRST[part];
    return (
      <View style={{ paddingVertical: 13 }}>
        <Stepper
          layout="big"
          label={label}
          value={legAmount(amount, t)}
          unit={
            <View style={{ width: 96 }}>
              <Segments<Measure>
                options={[
                  { value: 'tiempo', label: k.unit.tiempo, name: `${label}. ${k.byTime}` },
                  { value: 'distancia', label: k.unit.distancia, name: `${label}. ${k.byDistance}` },
                ]}
                value={how}
                onChange={(next) => {
                  if (next === how) return;
                  const far = sport.speed === 'velocidad' ? m * BIKE : m;
                  onChange({ ...plan, [part]: next === 'tiempo' ? minutes(min) : meters(far) });
                }}
              />
            </View>
          }
          onMinus={() => onChange({ ...plan, [part]: stepAmount(amount, -1) })}
          onPlus={() => onChange({ ...plan, [part]: stepAmount(amount, 1) })}
        />
      </View>
    );
  };
  return (
    <RowsCard>
      {end('warm', k.legs.calentar)}
      {repeated('fast', k.legs.rapido)}
      {repeated('easy', k.legs.suave)}
      <View style={{ paddingVertical: 13 }}>
        <Stepper
          layout="big"
          label={k.reps}
          value={String(plan.reps)}
          onMinus={() => reps(-1)}
          onPlus={() => reps(1)}
        />
      </View>
      {end('cool', k.legs.final)}
    </RowsCard>
  );
}
