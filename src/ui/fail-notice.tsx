// El aviso de que algo no se pudo hacer, arriba y encima de todo. Se va solo.
import { router, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { ZoneContext, contentWidth, radius, space, useTheme } from '@/theme';
import { closeFailure, notePlace, useFailure, watchFailures } from '@/ui/fail-watch';
import { Icon } from '@/ui/icon';
import { IconButton, Txt } from '@/ui/primitives';

/** Alcanza para leerlo con calma. */
const SHOWN_MS = 12_000;

/** El de la app; las ventanas traen el suyo (`app-modal.tsx`). */
export function AppFailNotice() {
  useEffect(watchFailures, []);
  const where = useSegments().join('/');
  useEffect(() => notePlace(where), [where]);
  return <FailNotice onTell={where === 'problema' ? undefined : () => router.push('/problema')} />;
}

/** `onTell`: lleva a contarlo. Desde una ventana no se puede, porque taparía la pantalla. */
export function FailNotice({ onTell }: { onTell?: () => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.failed.action;
  const insets = useSafeAreaInsets();
  const failure = useFailure();
  useEffect(() => {
    if (!failure) return;
    const timer = setTimeout(closeFailure, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [failure]);
  if (!failure) return null;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', top: insets.top + space.sm, left: space.md, right: space.md }}>
      <ZoneContext value="float">
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={[
            contentWidth,
            {
              paddingVertical: space.md,
              paddingLeft: space.lg,
              paddingRight: 6,
              flexDirection: 'row',
              gap: space.md,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: c.tone('#3D3D3D'),
              backgroundColor: c.floating,
              shadowColor: '#000',
              shadowOpacity: c.light ? 0.2 : 0.6,
              shadowRadius: 16,
              elevation: 12,
            },
          ]}>
          <Icon name="urgent" size={26} />
          <View style={{ flex: 1, gap: 3 }}>
            <Txt variant="subheading">{k.title}</Txt>
            <Txt variant="small">{k.text}</Txt>
            {onTell ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => {
                  closeFailure();
                  onTell();
                }}
                style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                <Txt variant="small" style={{ fontWeight: '600', textDecorationLine: 'underline' }}>
                  {t.problem.tell}
                </Txt>
              </Pressable>
            ) : null}
          </View>
          <IconButton icon="close" label={t.common.close} onPress={closeFailure} />
        </View>
      </ZoneContext>
    </View>
  );
}
