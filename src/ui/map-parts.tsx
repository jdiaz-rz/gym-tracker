// El interruptor del mapa y lo que se dice mientras carga o si falla. Sin proveedor de mapa no muestran nada.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { dayOfMonth } from '@/domain/logging';
import { type Piece, lostMinutes } from '@/domain/outing-path';
import { useLang, useT } from '@/i18n';
import { MAP } from '@/map/provider';
import type { useMapChoices } from '@/map/use-map-choices';
import type { MapImage } from '@/map/use-map-image';
import { type Palette, radius, space, touch, useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { Warning } from '@/ui/pieces';
import { SmallButton, Txt } from '@/ui/primitives';
import { SettingRow } from '@/ui/setting-rows';

type Choices = ReturnType<typeof useMapChoices>;

/** A quién se le pide el mapa y qué puede saber. */
export function useMapNote(): string {
  const k = useT().image.map;
  const lang = useLang();
  return MAP ? k.detail(MAP.name, MAP.where[lang]) : '';
}

/** Ver las calles y, con ellas, si el mapa va claro. */
export function MapSwitches({ choices: { on, light, setOn, setLight } }: { choices: Choices }) {
  const k = useT().image.map;
  const note = useMapNote();
  if (!MAP) return null;
  return (
    <>
      <SettingRow icon="map" title={k.title} detail={note} on={on} onPress={() => setOn(!on)} />
      {on ? <SettingRow icon="light" title={k.light} on={light} onPress={() => setLight(!light)} /> : null}
    </>
  );
}

/** Lo mismo debajo del mapa en grande: dos botones, y la nota solo mientras las calles están apagadas. */
export function MapChips({
  choices: { on, light, setOn, setLight },
  live,
}: {
  choices: Choices;
  /** Mientras se graba. */
  live: boolean;
}) {
  const k = useT().image.map;
  const lang = useLang();
  if (!MAP) return null;
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <IconChip icon="map" title={k.streets} on={on} onPress={() => setOn(!on)} />
        {on ? <IconChip icon="light" title={k.light} on={light} onPress={() => setLight(!light)} /> : null}
      </View>
      {on ? null : (
        <Txt variant="small" muted style={{ fontSize: 13 }}>
          {k.streetsNote(MAP.name, MAP.where[lang], live)}
        </Txt>
      )}
    </View>
  );
}

function IconChip({ icon, title, on, onPress }: { icon: IconName; title: string; on: boolean; onPress: () => void }) {
  const c = useTheme();
  const ink = on ? c.background : c.text;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={({ pressed }) => ({
        height: touch,
        paddingLeft: space.md,
        paddingRight: space.lg,
        borderRadius: touch / 2,
        backgroundColor: on ? c.text : c.tone('#262626'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        opacity: pressed ? 0.75 : 1,
      })}>
      <Icon name={icon} size={24} color={ink} />
      <Txt style={{ fontWeight: '600', color: ink }}>{title}</Txt>
    </Pressable>
  );
}

export function MapTrouble({ state, onRetry }: { state: MapImage['state']; onRetry: () => void }) {
  const c = useTheme();
  const k = useT().image.map;
  if (state === 'loading') {
    return (
      <Txt variant="small" muted>
        {k.loading}
      </Txt>
    );
  }
  if (state !== 'failed') return null;
  return (
    <View
      style={{
        alignSelf: 'stretch',
        padding: space.md,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: c.warning,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}>
      <Warning style={{ flex: 1, alignItems: 'center' }}>{k.failed}</Warning>
      <View style={{ width: 104 }}>
        <SmallButton title={k.retry} onPress={onRetry} />
      </View>
    </View>
  );
}

/** Qué es cada marca del recorrido. `colors`: los del mapa, que puede ir claro con la app oscura. */
export function RouteLegend({
  pieces,
  colors: m,
  ask,
  change,
}: {
  pieces: Piece[];
  colors: Palette;
  /** La pregunta por el camino conocido, en lugar de lo que se dice del tramo sin señal. */
  ask?: ReactNode;
  /** Cómo cambiar lo que se respondió. */
  change?: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.record.route;
  const days = [...new Set(pieces.flatMap((p) => p.from ?? []))];
  // Si no va como la app, lleva el fondo del mapa: así cada marca se ve igual que en él.
  const apart = m.surface !== c.surface;
  const ink = m.textMuted;
  return (
    <View style={{ gap: space.sm }}>
      <View
        style={[
          { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs },
          apart
            ? { paddingVertical: 10, paddingHorizontal: space.md, borderRadius: radius.sm, backgroundColor: m.surface }
            : null,
        ]}>
        <Legend text={k.begin} ink={ink} style={{ borderRadius: 6, borderWidth: 2.5, borderColor: m.text }} />
        <Legend text={k.end} ink={ink} style={{ borderRadius: 6, backgroundColor: m.text }} />
        {pieces.some((p) => p.fast) ? (
          <Legend
            text={k.fast}
            ink={ink}
            style={{ width: 18, height: 6, borderRadius: 3, backgroundColor: m.tone('#E03131') }}
          />
        ) : null}
      </View>
      {ask ??
        (pieces.some((p) => p.gap) ? (
          <View
            style={{
              padding: 14,
              borderRadius: radius.md,
              backgroundColor: c.panel,
              flexDirection: 'row',
              gap: 14,
            }}>
            <Icon name="signal" size={26} color={c.warning} mono />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="subheading">{k.lost(lostMinutes(pieces))}</Txt>
              {pieces.some((p) => p.gap && !p.from) ? (
                <Txt variant="small" muted>
                  {k.gapNote}
                </Txt>
              ) : null}
              {days.map((day) => (
                <Txt key={day} variant="small" muted>
                  {k.fillNote(dayOfMonth(day, t))}
                </Txt>
              ))}
              {change}
            </View>
          </View>
        ) : (
          (change ?? null)
        ))}
    </View>
  );
}

function Legend({ text, ink, style }: { text: string; ink: string; style: object }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={[{ width: 12, height: 12 }, style]} />
      <Txt variant="small" style={{ color: ink }}>
        {text}
      </Txt>
    </View>
  );
}
