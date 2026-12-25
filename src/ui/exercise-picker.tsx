// Elegir un ejercicio del catálogo, por nombre o por zona (para cambiar o agregar un ejercicio, una meta, una molestia).
// Se cierra con «atrás»: quien lo muestra lo pasa a `useLeaveGuard`.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { type ExerciseSummary, listExercises } from '@/db/catalog';
import { type Zone, zoneOf } from '@/domain/anatomy';
import { matchesSearch } from '@/domain/catalog';
import type { PairChoice } from '@/domain/day-draft';
import { space, useTheme } from '@/theme';
import { SearchField } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { Wide } from '@/ui/pieces';
import { Card, ScreenTitle, Txt } from '@/ui/primitives';
import { ZonePicker } from '@/ui/zone-picker';

export function ExercisePicker({
  title,
  pair,
  onPick,
}: {
  title: string;
  /** Al buscar la pareja de una biserie: primero los del mismo día, y sin ofrecer el propio ejercicio. */
  pair?: { choices: PairChoice[]; self: string[]; onPick: (choice: PairChoice) => void };
  onPick: (e: { id: string; name: string }) => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const [all, setAll] = useState<ExerciseSummary[]>([]);
  const [query, setQuery] = useState('');
  const [zone, setZone] = useState<Zone | null>(null);

  useEffect(() => {
    let alive = true;
    listExercises(db).then((list) => alive && setAll(list.sort((a, b) => a.name.localeCompare(b.name, 'es'))));
    return () => {
      alive = false;
    };
  }, [db]);

  const found = all.filter((e) => matchesSearch(e, query) && (!zone || zoneOf(e.primaryMuscle) === zone));
  const inDay = (pair?.choices ?? []).filter(
    (p) => (!query.trim() && !zone) || found.some((e) => p.exerciseIds.includes(e.id)),
  );
  const taken = pair ? [...pair.self, ...pair.choices.flatMap((p) => p.exerciseIds)] : [];
  const shown = found.filter((e) => !taken.includes(e.id));
  return (
    <View style={{ gap: space.md }}>
      <ScreenTitle>{title}</ScreenTitle>
      <Wide style={{ marginTop: 6 }}>
        <SearchField placeholder={t.week.picker.search} value={query} onChangeText={setQuery} />
      </Wide>
      <View style={{ marginHorizontal: space.xs - space.xl }}>
        <ZonePicker noAll value={zone ?? undefined} onChange={(z) => setZone(z === zone ? null : z)} />
      </View>
      {pair && inDay.length ? (
        <>
          <Txt variant="small" muted style={{ marginTop: space.sm }}>
            {t.week.picker.inDay}
          </Txt>
          <Card>
            {inDay.map((p, i) => (
              <PickRow key={p.id} first={i === 0} name={p.name} onPress={() => pair.onPick(p)} />
            ))}
          </Card>
          <Txt variant="small" muted style={{ marginTop: space.sm }}>
            {t.week.picker.others}
          </Txt>
        </>
      ) : null}
      <Card>
        {shown.map((e, i) => (
          <PickRow
            key={e.id}
            first={i === 0}
            name={e.name}
            detail={t.labels.muscles[e.primaryMuscle]}
            onPress={() => onPick({ id: e.id, name: e.name })}
          />
        ))}
        {shown.length === 0 ? (
          <Txt muted style={{ padding: space.lg }}>
            {all.length === 0 ? t.today.screen.loading : t.week.picker.none}
          </Txt>
        ) : null}
      </Card>
    </View>
  );
}

/** Un renglón para elegir: el nombre, y a la derecha lo que lo distingue. */
export function PickRow({
  first,
  name,
  detail,
  selected,
  onPress,
}: {
  first: boolean;
  name: string;
  detail?: string;
  selected?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 64,
        marginHorizontal: space.lg,
        paddingVertical: space.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt variant="subheading" style={{ flex: 1 }}>
        {name}
      </Txt>
      {detail ? (
        <Txt variant="small" muted style={{ maxWidth: '45%', textAlign: 'right' }}>
          {detail}
        </Txt>
      ) : null}
      {selected ? <Icon name="check" size={20} /> : null}
    </Pressable>
  );
}
