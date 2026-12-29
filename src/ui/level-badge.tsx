// La insignia del nivel, con su número: gris al empezar, roja con el primer título y con más piezas en cada uno.
import { View } from 'react-native';

import { frameOf } from '@/domain/level-rewards';
import { useT } from '@/i18n';
import { Txt } from '@/ui/primitives';
import { Shield } from '@/ui/shield';

export function LevelBadge({
  level,
  size,
  dim,
}: {
  level: number;
  /** El alto. */
  size: number;
  /** Todavía no se gana. */
  dim?: boolean;
}) {
  const t = useT();
  const text = String(level);
  const frame = frameOf(level);
  const letter = [34, 32, 25][text.length - 1] ?? 20;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={t.level.name(level)}>
      <Shield height={size} frame={frame} gray={frame === 0} dim={dim}>
        {(unit) => (
          <Txt
            variant="number"
            maxFontSizeMultiplier={1}
            style={{ fontSize: letter * unit, lineHeight: letter * unit * 1.2, fontWeight: '700', color: '#FFFFFF' }}>
            {text}
          </Txt>
        )}
      </Shield>
    </View>
  );
}
