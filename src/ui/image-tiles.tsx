// Las muestras que se tocan en «Crear imagen», de a tres por fila; con candado y su nivel si falta ganarlas.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { Tone } from '@/domain/image-scenes';
import { type BodyTint, REWARDS } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Txt } from '@/ui/primitives';
import { Torso } from '@/ui/reward-parts';

export function Tiles({ children }: { children: ReactNode }) {
  return (
    <View style={{ marginHorizontal: -space.xs, flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md }}>
      {children}
    </View>
  );
}

export function Tile({
  name,
  from,
  level,
  on,
  onPress,
  children,
}: {
  name: string;
  /** El nivel desde el que se puede usar. */
  from: number;
  level: number;
  on: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const locked = from > level;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={locked ? t.gymImage.backLocked(name, from) : name}
      accessibilityState={{ selected: on, disabled: locked }}
      disabled={locked}
      onPress={onPress}
      style={({ pressed }) => ({
        width: `${100 / 3}%`,
        paddingHorizontal: 2,
        gap: 5,
        opacity: pressed ? 0.7 : 1,
      })}>
      <View
        style={{ height: 72, padding: 2, borderWidth: 2, borderRadius: 18, borderColor: on ? c.text : 'transparent' }}>
        <View style={{ flex: 1, borderRadius: 14, overflow: 'hidden' }}>
          {children}
          {locked ? (
            <>
              <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(10,10,10,0.3)' }} />
              <View
                style={{
                  position: 'absolute',
                  right: 5,
                  bottom: 5,
                  width: 24,
                  height: 24,
                  borderRadius: 8,
                  backgroundColor: 'rgba(10,10,10,0.82)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Icon name="lock" size={15} color="#FFFFFF" mono />
              </View>
            </>
          ) : null}
        </View>
      </View>
      <Txt variant="small" muted={locked} numberOfLines={1} style={{ textAlign: 'center', fontWeight: '600' }}>
        {locked ? t.level.name(from) : name}
      </Txt>
    </Pressable>
  );
}

/** Los músculos trabajados: el color de siempre o un degradado ganado. */
export function TintTiles({
  level,
  base,
  value,
  onChange,
}: {
  level: number;
  /** El color de siempre. */
  base: string;
  value: BodyTint | null;
  onChange: (tint: BodyTint | null) => void;
}) {
  const t = useT();
  return (
    <Tiles>
      <Tile name={t.image.color.names.red} from={0} level={level} on={value === null} onPress={() => onChange(null)}>
        <Torso color={base} />
      </Tile>
      {REWARDS.map((r) =>
        r.kind === 'cuerpo' ? (
          <Tile
            key={r.tint}
            name={t.level.tints[r.tint]}
            from={r.level}
            level={level}
            on={value === r.tint}
            onPress={() => onChange(r.tint)}>
            <Torso tint={r.tint} />
          </Tile>
        ) : null,
      )}
    </Tiles>
  );
}

/** El resto del cuerpo: el que va con el fondo o un tono ganado. */
export function FigureTiles({
  level,
  auto,
  value,
  onChange,
}: {
  level: number;
  /** El tono que se parece al que sale solo con ese fondo; null: el apagado de siempre. */
  auto: Tone | null;
  value: Tone | null;
  onChange: (tone: Tone | null) => void;
}) {
  const { tones, figureAuto } = useT().gymImage;
  return (
    <Tiles>
      <Tile name={figureAuto} from={0} level={level} on={value === null} onPress={() => onChange(null)}>
        <Torso tone={auto} />
      </Tile>
      {REWARDS.map((r) =>
        r.kind === 'figura' ? (
          <Tile
            key={r.tone}
            name={tones[r.tone]}
            from={r.level}
            level={level}
            on={value === r.tone}
            onPress={() => onChange(r.tone)}>
            <Torso tone={r.tone} />
          </Tile>
        ) : null,
      )}
    </Tiles>
  );
}
