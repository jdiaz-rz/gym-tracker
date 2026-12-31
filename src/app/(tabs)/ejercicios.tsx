import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, View } from 'react-native';

import { useT } from '@/i18n';
import { type ExerciseSummary, listExercises } from '@/db/catalog';
import { type Zone, isMuscle, zoneOf } from '@/domain/anatomy';
import { groupByZone, matchesSearch } from '@/domain/catalog';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { ExercisePicture } from '@/ui/exercise-picture';
import { SearchField } from '@/ui/fields';
import { IconButton, ScreenTitle, SmallButton, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { ZonePicker } from '@/ui/zone-picker';
import { Icon } from '@/ui/icon';
import { useFail } from '@/ui/use-fail';

export default function CatalogScreen() {
  const db = useSQLiteContext();
  const c = useTheme();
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

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      listExercises(db).then(setExercises).catch(fail);
    }, [db, fail]),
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
    <View style={{ flex: 1, backgroundColor: c.background, paddingTop: space.md }}>
      <View style={[contentWidth, { paddingHorizontal: space.xl, gap: space.md }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.xs }}>
          <ScreenTitle room={312 - touch - space.md} style={{ flex: 1 }}>
            {k.title}
          </ScreenTitle>
          <View style={{ borderRadius: touch / 2, backgroundColor: c.accent }}>
            <IconButton
              icon="add"
              label={k.newExercise}
              color={c.onAccent}
              onPress={() => router.push('/ejercicio/nuevo')}
            />
          </View>
        </View>
        <SearchField placeholder={k.search} value={query} onChangeText={setQuery} />
      </View>

      <View style={[contentWidth, { marginTop: 14 }]}>
        <ZonePicker value={muscle ? undefined : zone} onChange={pickZone} />
        {muscle ? (
          <View style={{ flexDirection: 'row', paddingHorizontal: space.xl, paddingTop: space.md }}>
            <SmallButton
              light
              icon="close"
              title={t.labels.muscles[muscle]}
              label={k.clearMuscle(t.labels.muscles[muscle])}
              onPress={() => pickZone(null)}
            />
          </View>
        ) : null}
      </View>

      <SectionList
        automaticallyAdjustKeyboardInsets
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[
          contentWidth,
          { paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
        ]}
        ListEmptyComponent={
          <Txt muted style={{ marginTop: space.xl, textAlign: 'center' }}>
            {exercises.length === 0 ? t.today.screen.loading : t.week.picker.none}
          </Txt>
        }
        renderSectionHeader={({ section }) => (
          <Txt accessibilityRole="header" variant="heading" style={{ marginTop: space.xl, marginBottom: space.xs }}>
            {section.title}
          </Txt>
        )}
        renderItem={({ item, section }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/ejercicio/[id]', params: { id: item.id } })}
            style={({ pressed }) => ({
              minHeight: 72,
              paddingVertical: space.sm,
              borderBottomWidth: 1,
              borderBottomColor: c.line,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              opacity: pressed ? 0.6 : 1,
            })}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="subheading">{item.name}</Txt>
              <Txt variant="small" muted>
                {/* El músculo solo se dice si la zona no se llama igual. */}
                {t.labels.muscles[item.primaryMuscle] === section.title
                  ? ''
                  : `${t.labels.muscles[item.primaryMuscle]}, `}
                {k.variants(item.variantCount)}
                {item.isCustom ? k.yours : ''}
              </Txt>
            </View>
            <ExercisePicture of={item.picture} />
            <Icon name="forward" size={20} color={c.textFaint} />
          </Pressable>
        )}
      />
    </View>
  );
}
