import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { type ExerciseSummary, listExercises } from '@/db/catalog';
import { type Zone, ZONES, isMuscle, zoneOf } from '@/domain/anatomy';
import { groupByZone, matchesSearch } from '@/domain/catalog';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { AccentBar, Chip, Field, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';

export default function CatalogScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const t = useT();
  const k = t.catalog.list;
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [query, setQuery] = useState('');
  const [zone, setZone] = useState<Zone | null>(null);
  // Al venir de un músculo del cuerpo, en Progreso, solo salen los suyos hasta que se quite.
  const { musculo } = useLocalSearchParams<{ musculo?: string }>();
  const muscle = musculo && isMuscle(musculo) ? musculo : null;
  const pickZone = (z: Zone | null) => {
    if (muscle) router.setParams({ musculo: undefined });
    setZone(z);
  };

  useFocusEffect(
    useCallback(() => {
      listExercises(db).then(setExercises);
    }, [db]),
  );

  const sections = useMemo(() => {
    const filtered = exercises.filter(
      (e) =>
        matchesSearch(e, query) &&
        (muscle ? e.primaryMuscle === muscle : zone === null || zoneOf(e.primaryMuscle) === zone),
    );
    return groupByZone(filtered).map((g) => ({ title: t.labels.zones[g.zone], data: g.items }));
  }, [exercises, query, zone, muscle, t]);

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + space.lg }}>
      <View style={[contentWidth, { paddingHorizontal: space.lg, gap: space.md }]}>
        <View>
          <TopBar action={{ label: k.newExercise, onPress: () => router.push('/ejercicio/nuevo') }} />
          <View style={{ gap: space.sm, marginTop: space.xs }}>
            <Txt variant="title">{k.title}</Txt>
            <AccentBar />
          </View>
        </View>
        <Field placeholder={k.search} value={query} onChangeText={setQuery} />
      </View>

      <View style={contentWidth}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md }}>
          {muscle ? <Chip label={`${t.labels.muscles[muscle]}  ✕`} selected onPress={() => pickZone(null)} /> : null}
          <Chip label={k.all} selected={!muscle && zone === null} onPress={() => pickZone(null)} />
          {ZONES.map((z) => (
            <Chip
              key={z}
              label={t.labels.zones[z]}
              selected={!muscle && zone === z}
              onPress={() => pickZone(!muscle && zone === z ? null : z)}
            />
          ))}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[
          contentWidth,
          { paddingHorizontal: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
        ]}
        ListEmptyComponent={
          <Txt muted style={{ marginTop: space.xl, textAlign: 'center' }}>
            {exercises.length === 0 ? t.today.screen.loading : t.week.picker.none}
          </Txt>
        }
        renderSectionHeader={({ section }) => (
          <Txt variant="label" muted style={{ marginTop: space.lg, marginBottom: space.sm }}>
            {section.title}
          </Txt>
        )}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/ejercicio/[id]', params: { id: item.id } })}
            style={({ pressed }) => ({
              minHeight: touch + 8,
              paddingVertical: space.md,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
              flexDirection: 'row',
              alignItems: 'center',
              opacity: pressed ? 0.6 : 1,
            })}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontWeight: '700' }}>{item.name}</Txt>
              <Txt variant="small" muted>
                {t.labels.muscles[item.primaryMuscle]} · {k.variants(item.variantCount)}
                {item.isCustom ? k.yours : ''}
              </Txt>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
          </Pressable>
        )}
      />
    </View>
  );
}
