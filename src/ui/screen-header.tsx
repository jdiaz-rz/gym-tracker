// Encabezado de las pantallas de adentro: «‹ de dónde vengo» y, si la pantalla lo pide, un botón a la derecha. El título va en la hoja y se desliza con ella.
import { type NativeStackHeaderProps, router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

export function ScreenHeader({ navigation, route, options }: NativeStackHeaderProps) {
  const c = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  // El encabezado se dibuja antes de que la pantalla entre en la pila: por eso se mira otra vez cuando la pila cambia.
  const label = useSyncExternalStore(
    (onChange) => navigation.addListener('state', onChange),
    () => {
      const { routes } = navigation.getState();
      const from = routes[routes.findIndex((r) => r.key === route.key) - 1];
      return from ? originName(from, t) : null;
    },
    () => null,
  );
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : router.replace('/'));
  return (
    <View style={{ backgroundColor: c.background, paddingTop: insets.top }}>
      <View
        style={[
          contentWidth,
          {
            paddingLeft: space.md,
            paddingRight: space.xl,
            paddingTop: space.xs,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          },
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label ? t.common.backTo(label) : t.common.back}
          onPress={goBack}
          style={({ pressed }) => ({
            minHeight: touch,
            paddingRight: space.md,
            flexDirection: 'row',
            alignItems: 'center',
            opacity: pressed ? 0.6 : 1,
          })}>
          <View style={{ width: touch, alignItems: 'center' }}>
            <Icon name="back" />
          </View>
          <Txt muted>{label ?? t.common.back}</Txt>
        </Pressable>
        {options.headerRight?.({ canGoBack: navigation.canGoBack() })}
      </View>
    </View>
  );
}

type Origin = { name: string; params?: object; state?: { index?: number; routes: { name: string }[] } };

/** El nombre de la pantalla anterior, o null si no tiene uno corto (el nombre de un ejercicio, por ejemplo). */
function originName(from: Origin, t: ReturnType<typeof useT>): string | null {
  // Sin estado guardado la pestaña abierta es la inicial.
  const tab = from.state?.routes[from.state.index ?? 0]?.name;
  switch (from.name) {
    case '(tabs)':
      switch (tab) {
        case 'semana':
          return t.tabs.week;
        case 'rutinas':
          return t.tabs.routines;
        case 'progreso':
          return t.tabs.progress;
        case 'ejercicios':
          return t.tabs.exercises;
        default:
          return t.tabs.today;
      }
    case '(deporte)':
      return tab === 'salidas' ? t.sports.tabs.history : tab === 'avance' ? t.tabs.progress : t.sports.tabs.log;
    case 'avisos':
      return t.notices.title;
    case 'ajustes':
      return t.titles.settings;
    case 'ajuste/[seccion]': {
      const section = from.params && 'seccion' in from.params ? from.params.seccion : null;
      return section === 'cuerpo' || section === 'cuenta' ? t.settings.sections[section] : null;
    }
    case 'medidas':
      return t.bodyLog.measures;
    case 'nivel':
      return t.level.title;
    case 'logros':
      return t.achievements.page;
    case 'intervalos':
      return t.intervals.title;
    case 'todo':
      return t.allSports.name;
    case 'calendario/[anio]':
      return t.titles.calendar;
    case 'editar-rutina/[id]':
      return t.titles.editRoutine;
    case 'editar-dia/[id]':
      return t.titles.editDay;
    case 'editar-hoy':
      return t.titles.editToday;
    default:
      return null;
  }
}
