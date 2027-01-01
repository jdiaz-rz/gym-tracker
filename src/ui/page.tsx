// Una pantalla con su título, lo que explica y abajo, siempre a la vista, sus botones.
import { type ReactNode, useEffect } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { ScreenTitle, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE, useAboveBar } from '@/ui/rest-bar';

/** «‹ de dónde vengo». Sin nombre, solo la flecha. */
export function BackLink({ label, onPress }: { label?: string | null; onPress: () => void }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label && label !== t.common.back ? t.common.backTo(label) : t.common.back}
      onPress={onPress}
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
      {label ? <Txt muted>{label}</Txt> : null}
    </Pressable>
  );
}

/** El botón de atrás de Android hace lo mismo que la flecha: en un paso de adentro no se sale de la pantalla. */
function useAndroidBack(onBack: (() => void) | undefined) {
  useEffect(() => {
    if (!onBack || Platform.OS !== 'android') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => listener.remove();
  }, [onBack]);
}

export type Back = { label?: string; onPress: () => void };

export function Page({
  back,
  badge,
  title,
  text,
  middle,
  typing,
  foot,
  children,
}: {
  /** Si la pantalla no lleva el encabezado de siempre (`headerShown: false`). */
  back?: Back;
  /** Un escudo encima del título. */
  badge?: ReactNode;
  title?: string;
  text?: ReactNode;
  /** Lo de adentro, en la mitad del alto. */
  middle?: boolean;
  /** Se escribe algo: los botones van con lo demás, para que el teclado no los deje encima del campo. */
  typing?: boolean;
  foot?: ReactNode;
  children?: ReactNode;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const above = useAboveBar();
  useAndroidBack(back?.onPress);
  const buttons = foot ? (
    <View
      style={[
        typing ? { marginHorizontal: -space.md } : [contentWidth, { paddingHorizontal: space.md }],
        { paddingTop: space.lg, paddingBottom: above + space.sm, gap: space.sm },
        typing ? { marginTop: 'auto' } : null,
      ]}>
      {foot}
    </View>
  ) : null;
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {back ? (
        <View
          style={[contentWidth, { paddingLeft: space.md, paddingTop: insets.top + space.xs, flexDirection: 'row' }]}>
          <BackLink label={back.label} onPress={back.onPress} />
        </View>
      ) : null}
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[
          contentWidth,
          {
            flexGrow: 1,
            justifyContent: middle ? 'center' : undefined,
            paddingHorizontal: space.xl,
            paddingTop: badge && !middle ? 18 : space.xs,
            paddingBottom: foot ? (typing ? 0 : space.lg) : typing ? above + space.sm : space.xxl + REST_BAR_SPACE,
          },
        ]}>
        {badge ? <View style={{ marginBottom: 22, alignSelf: middle ? 'center' : 'flex-start' }}>{badge}</View> : null}
        {title ? <ScreenTitle style={middle ? { textAlign: 'center' } : undefined}>{title}</ScreenTitle> : null}
        {text ? (
          <Txt style={{ marginTop: 10, color: c.textSoft, textAlign: middle ? 'center' : undefined }}>{text}</Txt>
        ) : null}
        {children}
        {typing ? buttons : null}
      </ScrollView>
      {typing ? null : buttons}
    </View>
  );
}
