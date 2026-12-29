// Una pantalla de la bienvenida: volver, en qué paso va, el título y abajo, siempre a la vista, su botón.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { TextButton } from '@/ui/pieces';
import { IconButton, Txt } from '@/ui/primitives';

const STEPS = 3;

export function WelcomePage({
  step,
  title,
  text,
  onSkip,
  footer,
  children,
}: {
  step: number;
  title: string;
  text: string;
  onSkip?: () => void;
  footer: ReactNode;
  children: ReactNode;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.welcome;
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View
        style={[
          contentWidth,
          { paddingHorizontal: space.xl, paddingTop: insets.top + space.sm, paddingBottom: space.sm },
        ]}>
        <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ marginLeft: -10 }}>
            <IconButton icon="back" label={t.common.back} onPress={() => router.back()} />
          </View>
          {onSkip ? <TextButton title={k.skip} onPress={onSkip} /> : null}
        </View>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={k.step(step, STEPS)}
          style={{ marginTop: 10, flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View
              key={i}
              style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < step ? c.accentBright : c.border }}
            />
          ))}
        </View>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[
          contentWidth,
          { paddingHorizontal: space.xl, paddingTop: 18, paddingBottom: space.xl },
        ]}>
        <WelcomeTitle size={34}>{title}</WelcomeTitle>
        <Txt muted style={{ marginTop: space.md, lineHeight: 22 }}>
          {text}
        </Txt>
        {children}
      </ScrollView>
      <WelcomeFooter>{footer}</WelcomeFooter>
    </View>
  );
}

export function WelcomeTitle({ size, children }: { size: number; children: string }) {
  return (
    <Txt
      accessibilityRole="header"
      variant="title"
      style={{ fontSize: size, lineHeight: Math.round(size * 1.1), letterSpacing: size * -0.02 }}>
      {children}
    </Txt>
  );
}

export function WelcomeFooter({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        contentWidth,
        { paddingHorizontal: space.md, paddingTop: 14, paddingBottom: insets.bottom + space.lg, gap: space.sm },
      ]}>
      {children}
    </View>
  );
}
