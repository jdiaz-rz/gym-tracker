// Gráfica del peso corporal en Progreso. Solo aparece si hay algún peso anotado en el perfil.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { getProfile, listBodyWeights } from '@/db/profile';
import { loadText, shortDate } from '@/domain/logging';
import type { BodyWeight } from '@/domain/profile';
import type { WeightUnit } from '@/domain/units';
import { space } from '@/theme';
import { LineChart } from '@/ui/line-chart';
import { Card, SectionLabel, Txt, SmallButton } from '@/ui/primitives';

export function BodyWeightChart() {
  const t = useT();
  const k = t.profile;
  const db = useSQLiteContext();
  const [data, setData] = useState<{ weights: BodyWeight[]; unit: WeightUnit } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([listBodyWeights(db), getProfile(db)]).then(([weights, p]) => {
        if (!alive) return;
        setData({ weights, unit: p.unit });
        setSelected(null);
      });
      return () => {
        alive = false;
      };
    }, [db]),
  );
  if (!data?.weights.length) return null;

  const { weights, unit } = data;
  const text = (kg: number) => `${loadText(kg, unit, t)} ${unit}`;
  const pick = selected ?? weights.length - 1;
  return (
    <>
      <SectionLabel>{k.weight}</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
          <Txt variant="number" style={{ fontSize: 26, lineHeight: 30 }}>
            {text(weights[pick].kg)}
          </Txt>
          <Txt muted>{shortDate(weights[pick].date, t)}</Txt>
        </View>
        {weights.length > 1 ? (
          <LineChart
            points={weights.map((e) => ({ value: e.kg, label: shortDate(e.date, t) }))}
            selected={pick}
            onSelect={setSelected}
            format={text}
            label={k.weight}
          />
        ) : null}
        <View style={{ flexDirection: 'row' }}>
          <SmallButton
            title={k.chartEdit}
            onPress={() => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'perfil' } })}
          />
        </View>
      </Card>
    </>
  );
}
