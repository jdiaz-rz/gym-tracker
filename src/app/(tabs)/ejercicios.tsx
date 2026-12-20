import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type ExerciseSummary, listExercises } from '@/db/catalog';
import { type Zone, ZONE_LABEL, ZONES, muscleLabel, zoneOf } from '@/domain/anatomy';
import { groupByZone, matchesSearch } from '@/domain/catalog';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { AccentBar, Chip, Field, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';

export default function CatalogScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [exercises, setExercises] = useState<ExerciseSummary[]>([]);
  const [query, setQuery] = useState('');
  const [zone, setZone] = useState<Zone | null>(null);

  useFocusEffect(
    useCallback(() => {
      listExercises(db).then(setExercises);
    }, [db]),
  );

  const sections = useMemo(() => {
    const filtered = exercises.filter(
      (e) => matchesSearch(e, query) && (zone === null || zoneOf(e.primaryMuscle) === zone),
    );
    return groupByZone(filtered).map((g) => ({ title: ZONE_LABEL[g.zone], data: g.items }));
  }, [exercises, query, zone]);

  return (
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + space.lg }}>
      <View style={[contentWidth, { paddingHorizontal: space.lg, gap: space.md }]}>
        <View>
          <TopBar />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              marginTop: space.xs,
            }}>
            <View style={{ gap: space.sm }}>
              <Txt variant="title">Ejercicios</Txt>
              <AccentBar />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nuevo ejercicio"
              onPress={() => router.push('/ejercicio/nuevo')}
              style={({ pressed }) => ({
                width: touch,
                height: touch,
                borderRadius: radius.pill,
                backgroundColor: c.accent,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.75 : 1,
              })}>
              <Ionicons name="add" size={28} color={c.onAccent} />
            </Pressable>
          </View>
        </View>
        <Field placeholder="Buscar (ej. jalón, predicador)" value={query} onChangeText={setQuery} />
      </View>

      <View style={contentWidth}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md }}>
          <Chip label="Todas" selected={zone === null} onPress={() => setZone(null)} />
          {ZONES.map((z) => (
            <Chip key={z} label={ZONE_LABEL[z]} selected={zone === z} onPress={() => setZone(zone === z ? null : z)} />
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
            {exercises.length === 0 ? 'Cargando…' : 'No hay ejercicios con ese nombre.'}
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
                {muscleLabel(item.primaryMuscle)} · {item.variantCount}{' '}
                {item.variantCount === 1 ? 'variante' : 'variantes'}
                {item.isCustom ? ' · tuyo' : ''}
              </Txt>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
          </Pressable>
        )}
      />
    </View>
  );
}
