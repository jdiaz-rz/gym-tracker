// El peso corporal en Progreso: su gráfica o, sin ningún peso anotado, la invitación a anotarlo.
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
import { Icon } from '@/ui/icon';
import { LineChart } from '@/ui/line-chart';
import { Button, Card, SectionLabel, Txt } from '@/ui/primitives';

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
  if (!data) return null;

  const { weights, unit } = data;
  const edit = () => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'perfil' } });
  if (!weights.length) {
    return (
      <>
        <SectionLabel>{k.weight}</SectionLabel>
        <Card style={{ paddingVertical: 18, paddingHorizontal: space.lg, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <Icon name="bodyWeight" size={34} />
            <Txt muted style={{ flex: 1 }}>
              {k.chartEmpty}
            </Txt>
          </View>
          <Button kind="secondary" icon="edit" title={k.chartAdd} onPress={edit} />
        </Card>
      </>
    );
  }

  const text = (kg: number) => `${loadText(kg, unit, t)} ${unit}`;
  const pick = selected ?? weights.length - 1;
  return (
    <>
      <SectionLabel>{k.weight}</SectionLabel>
      <Card style={{ padding: space.lg, paddingTop: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt variant="number" style={{ fontSize: 30, lineHeight: 35 }}>
              {text(weights[pick].kg)}
            </Txt>
            <Txt variant="small" muted>
              {shortDate(weights[pick].date, t)}
            </Txt>
          </View>
          <Icon name="bodyWeight" size={34} />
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
        <Button kind="secondary" icon="edit" title={k.chartEdit} onPress={edit} />
      </Card>
    </>
  );
}
