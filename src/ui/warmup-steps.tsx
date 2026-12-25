// Los pesos del calentamiento subiendo hasta la primera serie, como escalones.
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

export type WarmupStep = { load: number; text: string; label: string; kind: 'calentamiento' | 'actual' | 'serie' };

const HEIGHT = 84;
/** Con más no se leen: se muestran los últimos. */
const MAX = 5;

export function WarmupSteps({ steps }: { steps: WarmupStep[] }) {
  const c = useTheme();
  if (steps.length < 2) return null;
  const top = Math.max(...steps.map((s) => s.load));
  return (
    <View style={{ height: HEIGHT, marginBottom: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
      {steps.slice(-MAX).map((s) => {
        const color = s.kind === 'actual' ? c.onAccent : c.textSoft;
        return (
          <View
            key={s.label}
            style={{
              flex: 1,
              height: Math.round(HEIGHT * Math.max(0.56, s.load / top)),
              paddingBottom: 7,
              borderRadius: 10,
              borderWidth: s.kind === 'serie' ? 1 : 0,
              borderColor: c.tone('#4A4A4A'),
              backgroundColor: s.kind === 'actual' ? c.accent : s.kind === 'serie' ? 'transparent' : c.panel,
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}>
            <Txt numberOfLines={1} style={{ lineHeight: 18, fontWeight: '600', color }}>
              {s.text}
            </Txt>
            <Txt numberOfLines={1} style={{ fontSize: 12, lineHeight: 15, color }}>
              {s.label}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}
