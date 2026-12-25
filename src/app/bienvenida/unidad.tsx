import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { setBodyUnit } from '@/db/profile';
import type { WeightUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { Wide } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { UnitDisc } from '@/ui/unit-disc';
import { WelcomePage, WelcomeTitle } from '@/ui/welcome-page';

export default function WelcomeUnit() {
  const c = useTheme();
  const k = useT().welcome.unit;
  const db = useSQLiteContext();
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const next = async () => {
    await setBodyUnit(db, unit);
    router.push('/bienvenida/rutina');
  };
  return (
    <WelcomePage step={1} title={k.title} text={k.text} footer={<Button title={k.next[unit]} onPress={next} />}>
      <Wide style={{ marginTop: 28, flexDirection: 'row', gap: space.sm }}>
        {(['kg', 'lb'] as const).map((u) => {
          const on = u === unit;
          return (
            <Pressable
              key={u}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={k.names[u]}
              onPress={() => setUnit(u)}
              style={({ pressed }) => ({
                flex: 1,
                paddingTop: 22,
                paddingBottom: 18,
                paddingHorizontal: 6,
                borderRadius: radius.lg,
                borderWidth: 2,
                borderColor: on ? c.text : c.surface,
                backgroundColor: on ? c.surfaceRaised : c.surface,
                alignItems: 'center',
                gap: 18,
                opacity: pressed ? 0.75 : 1,
              })}>
              <UnitDisc unit={u} />
              <View style={{ alignItems: 'center', gap: space.xs }}>
                <WelcomeTitle size={34}>{u}</WelcomeTitle>
                <Txt variant="small" style={{ color: c.textSoft }}>
                  {k.names[u]}
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </Wide>
      <Txt variant="small" muted style={{ marginTop: 20, lineHeight: 20 }}>
        {k.note[unit]}
      </Txt>
    </WelcomePage>
  );
}
