// La semana del plan de salidas en barras: cuánto toca cada día y, en el color, de qué tipo es.
import { View } from 'react-native';

import {
  type OutingKind,
  OUTING_KINDS,
  type PlanValues,
  planHeights,
  shortAmount,
  whatText,
} from '@/domain/outing-plan';
import { WEEKDAYS, type Weekday } from '@/domain/routine';
import type { OutingSport } from '@/domain/sports';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

function useKindColor(): Record<OutingKind, string> {
  const c = useTheme();
  return { suave: c.accent, larga: c.accentBright, rapida: c.tone('#D9D9D9') };
}

export function PlanBars({
  plan,
  sport,
  height,
}: {
  plan: (PlanValues & { weekday: Weekday })[];
  sport: OutingSport;
  /** De la barra más alta. */
  height: number;
}) {
  const c = useTheme();
  const t = useT();
  const color = useKindColor();
  const heights = planHeights(plan, sport);
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {WEEKDAYS.map((w) => {
        const at = plan.findIndex((p) => p.weekday === w);
        const planned = at < 0 ? null : plan[at];
        return (
          <View
            key={w}
            accessible={!!planned}
            aria-hidden={!planned}
            accessibilityLabel={planned ? `${t.common.weekdays[w]}: ${whatText(planned, t)}` : undefined}
            style={{ flex: 1 }}>
            <View style={{ height: height + 22, justifyContent: 'flex-end' }}>
              {planned ? (
                <Txt
                  variant="small"
                  numberOfLines={1}
                  style={{ marginBottom: 4, textAlign: 'center', fontWeight: '600' }}>
                  {shortAmount(planned, t)}
                </Txt>
              ) : null}
              <View
                style={{
                  height: planned ? Math.max(10, Math.round(heights[at] * height)) : 3,
                  borderRadius: 3,
                  borderTopLeftRadius: planned ? 7 : 3,
                  borderTopRightRadius: planned ? 7 : 3,
                  backgroundColor: planned ? color[planned.kind] : c.tone('#333333'),
                }}
              />
            </View>
            <View style={{ marginTop: space.sm, paddingTop: 7, borderTopWidth: 1, borderTopColor: c.tone('#3A3A3A') }}>
              <Txt
                variant="small"
                style={{
                  fontSize: 13,
                  textAlign: 'center',
                  fontWeight: planned ? '600' : '400',
                  color: planned ? c.text : c.tone('#8F8F8F'),
                }}>
                {t.common.weekdaysShort[w][0]}
              </Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Qué color es cada tipo. */
export function KindLegend() {
  const c = useTheme();
  const t = useT();
  const color = useKindColor();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs }}>
      {OUTING_KINDS.map((kind) => (
        <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: color[kind] }} />
          <Txt variant="small" style={{ color: c.textSoft }}>
            {t.plan.kinds[kind]}
          </Txt>
        </View>
      ))}
    </View>
  );
}
