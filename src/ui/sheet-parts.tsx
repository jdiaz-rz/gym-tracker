// Partes de la hoja de un ejercicio de hoy: cambiar al otro de la biserie, elegir variante, la vez anterior y el final.
import { router, useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useRef } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { Pressable, View } from 'react-native';

import type { LogState } from '@/db/session';
import { summarizeWithDrops } from '@/domain/drops';
import { type LoggedSet, shortDate } from '@/domain/logging';
import type { WeightUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Button, CARD_BLEED, Txt } from '@/ui/primitives';
import { Chip, Segments } from '@/ui/segments';
import { useRestTimer } from '@/ui/rest-timer';

/** «Biserie, cambiar a …», con las series que lleva el otro. */
export function PairSwitch({
  name,
  done,
  of,
  onPress,
}: {
  name: string;
  done: number;
  of: number;
  onPress: () => void;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 72,
        marginTop: space.lg,
        marginHorizontal: -CARD_BLEED,
        paddingVertical: space.md,
        paddingHorizontal: space.lg,
        borderRadius: radius.md + 2,
        backgroundColor: c.surfaceRaised,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Icon name="link" size={30} />
      <View style={{ flex: 1 }}>
        <Txt variant="small" muted>
          {t.session.sheet.pair}
        </Txt>
        <Txt variant="subheading">{name}</Txt>
      </View>
      <Txt variant="small" muted>
        {t.common.countOf(done, of)}
      </Txt>
    </Pressable>
  );
}

/** Más de esto no cabe en una sola barra en un celular. */
const BAR_CHARS = 34;

/** Elegir entre pocas opciones: en una barra si caben o en botones sueltos si no. */
export function Choices({
  title,
  options,
  value,
  onChange,
}: {
  title?: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  if (options.length < 2) return null;
  const fits = options.length <= 4 && options.reduce((n, o) => n + o.label.length, 0) <= BAR_CHARS;
  return (
    <View style={{ marginTop: space.lg, gap: space.sm }}>
      {title ? (
        <Txt variant="label" muted>
          {title}
        </Txt>
      ) : null}
      {fits ? (
        <View style={{ marginHorizontal: -CARD_BLEED }}>
          <Segments options={options} value={value} onChange={onChange} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {options.map((o) => (
            <Chip key={o.value} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
          ))}
        </View>
      )}
    </View>
  );
}

export function PreviousTime({
  sets,
  unit,
  timed,
  skipped,
}: {
  sets: LoggedSet[];
  unit: WeightUnit;
  timed?: boolean;
  /** La de verdad anterior, que no se compara porque fue en otro momento del entreno. */
  skipped: LogState['skipped'];
}) {
  const t = useT();
  const k = t.session.sheet;
  return (
    <View style={{ marginTop: 30, gap: 6 }}>
      <Txt accessibilityRole="header" variant="heading">
        {skipped ? k.alike : k.previous}
      </Txt>
      {sets.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
          <Txt variant="subheading" style={{ flex: 1 }}>
            {summarizeWithDrops(sets, unit, t, timed)}
          </Txt>
          <Txt variant="small" muted>
            {shortDate(sets[0].date, t)}
          </Txt>
        </View>
      ) : (
        <View>
          <Txt style={{ fontWeight: '600' }}>{k.firstTime}</Txt>
          <Txt muted>{timed ? t.session.hold.firstTime : k.firstTimeHint}</Txt>
        </View>
      )}
      {skipped ? (
        <Txt variant="small" muted>
          {(skipped.fresher ? k.skippedTired : k.skippedFresh)(shortDate(skipped.date, t))}
        </Txt>
      ) : null}
    </View>
  );
}

/** Lo que ocupa el lugar de la serie cuando ya están todas: cuántas fueron y con qué seguir. */
export function Finished({
  pair,
  sets,
  next,
  onNext,
}: {
  pair: boolean;
  sets: number;
  /** El ejercicio que sigue, o null si ya está todo. */
  next: string | null;
  onNext: () => void;
}) {
  const t = useT();
  const k = t.session.entry;
  return (
    <View>
      <Icon name="gym" size={64} />
      <Txt
        accessibilityRole="header"
        variant="heading"
        style={{ marginTop: space.md, marginBottom: space.xs, fontSize: 24, lineHeight: 29 }}>
        {pair ? k.pairDone : k.done}
      </Txt>
      <Txt muted style={{ marginBottom: space.lg }}>
        {k.doneText(sets)}
        {next ? '' : ` ${t.session.rest.allDone}`}
      </Txt>
      {next ? (
        <Button title={k.goOn(next)} icon="forward" onPress={onNext} />
      ) : (
        <View style={{ gap: space.sm }}>
          <Button title={t.today.screen.seeSummary} onPress={() => router.push('/resumen')} />
          <Button title={k.backToday} kind="secondary" onPress={() => router.dismissTo('/')} />
        </View>
      )}
    </View>
  );
}

/** Avisa si el panel de descanso se está viendo, para que la barra flotante no lo repita. Va dentro del panel de la hoja. */
export function useRestInView() {
  const { setPanelInView } = useRestTimer();
  const at = useRef({ top: 0, height: 0, scroll: 0, screen: 0, clock: [20, 80] });
  const tell = useCallback(() => {
    const { top, height, scroll, screen, clock } = at.current;
    // Basta con que se vea el tiempo.
    setPanelInView(height > 0 && top + clock[1] < scroll + screen && top + clock[0] > scroll);
  }, [setPanelInView]);
  useFocusEffect(
    useCallback(() => {
      tell();
      return () => setPanelInView(false);
    }, [tell, setPanelInView]),
  );
  return {
    scroll: {
      scrollEventThrottle: 100,
      onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        at.current.scroll = e.nativeEvent.contentOffset.y;
        tell();
      },
      onLayout: (e: LayoutChangeEvent) => {
        at.current.screen = e.nativeEvent.layout.height;
        tell();
      },
    },
    /** `clock`: entre qué alturas del panel va el tiempo. */
    panel: (children: ReactNode, clock = [20, 80]) => (
      <View
        onLayout={(e) => {
          at.current.clock = clock;
          at.current.top = e.nativeEvent.layout.y;
          at.current.height = e.nativeEvent.layout.height;
          tell();
        }}>
        {children}
      </View>
    ),
  };
}
