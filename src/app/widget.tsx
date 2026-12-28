// Escoger cuál widget poner en la pantalla de inicio.
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { Warning, Wide } from '@/ui/pieces';
import { Button, ScreenTitle, Txt } from '@/ui/primitives';
import { OutingSample, TodaySample, WeekSample } from '@/ui/widget-samples';

import { TodayWidget, type WidgetId } from '../../modules/today-widget';

const WIDGETS = [
  ['hoy', TodaySample],
  ['semana', WeekSample],
  ['salida', OutingSample],
] as const satisfies (readonly [WidgetId, () => React.ReactNode])[];

export default function WidgetScreen() {
  const c = useTheme();
  const k = useT().widget.page;
  const [chosen, setChosen] = useState<WidgetId>('hoy');
  const [byHand, setByHand] = useState(false);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl }]}>
      <ScreenTitle>{k.title}</ScreenTitle>
      <Txt muted style={{ marginTop: space.xs, marginBottom: space.lg }}>
        {k.intro}
      </Txt>
      <Wide style={{ gap: 14 }}>
        <View accessibilityRole="radiogroup" style={{ gap: 14 }}>
          {WIDGETS.map(([id, Sample]) => {
            const on = id === chosen;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                aria-checked={on}
                accessibilityLabel={`${k.names[id]}. ${k.notes[id]}`}
                onPress={() => setChosen(id)}
                style={({ pressed }) => ({
                  padding: 16,
                  gap: 14,
                  borderRadius: 26,
                  borderWidth: 2,
                  borderColor: on ? c.text : 'transparent',
                  backgroundColor: c.tone('#1F1F1F'),
                  opacity: pressed ? 0.8 : 1,
                })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <View style={{ flex: 1 }}>
                    <Txt variant="subheading">{k.names[id]}</Txt>
                    <Txt variant="small" muted>
                      {k.notes[id]}
                    </Txt>
                  </View>
                  <View
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      borderWidth: on ? 0 : 2,
                      borderColor: c.textFaint,
                      backgroundColor: on ? c.text : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    {on ? <Icon name="check" size={16} color={c.background} mono /> : null}
                  </View>
                </View>
                <Sample />
              </Pressable>
            );
          })}
        </View>
        {byHand ? <Warning>{k.byHand}</Warning> : null}
        <Button title={k.put} onPress={() => setByHand(!TodayWidget?.pin(chosen))} />
      </Wide>
    </ScrollView>
  );
}
