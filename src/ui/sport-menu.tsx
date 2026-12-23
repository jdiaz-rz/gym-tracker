// Menú de arriba a la izquierda («Gym ▾») para cambiar de deporte. La app recuerda el último.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { saveSport } from '@/db/outings';
import { OUTING_SPORTS, type SportId } from '@/domain/sports';
import { font, radius, space, touch, useTheme } from '@/theme';
import { setSport } from '@/ui/current-sport';
import { Txt } from '@/ui/primitives';

const OPTIONS = [{ id: 'gym', icon: 'barbell-outline' }, ...OUTING_SPORTS] as const;

export function SportMenu({ current }: { current: SportId }) {
  const c = useTheme();
  const t = useT();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const choose = (id: SportId) => {
    setOpen(false);
    if (id === current) return;
    setSport(id);
    saveSport(db, id);
    // Entre deportes por salidas las pantallas son las mismas: se queda en la pestaña en que estaba.
    if (id === 'gym') router.replace('/');
    else if (current === 'gym') router.replace('/registrar');
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.sports.menu.change(t.sports.names[current])}
        onPress={() => setOpen(true)}
        hitSlop={4}
        style={({ pressed }) => ({
          height: touch,
          // Mide 48 de alto pero no empuja la línea, como el botón de Ajustes.
          marginVertical: -(touch - font.label.lineHeight) / 2,
          paddingRight: space.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.xs,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Txt style={{ fontWeight: '800' }}>{t.sports.names[current]}</Txt>
        <Ionicons name="chevron-down" size={16} color={c.textMuted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.sports.menu.close}
            onPress={() => setOpen(false)}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.5)' }}
          />
          <View
            accessibilityViewIsModal
            style={{
              marginTop: insets.top + space.lg + touch / 2 + space.sm,
              width: '100%',
              maxWidth: 720,
              alignSelf: 'center',
              paddingHorizontal: space.lg,
              pointerEvents: 'box-none',
            }}>
            <View
              style={{
                width: 220,
                backgroundColor: c.surfaceRaised,
                borderColor: c.border,
                borderWidth: 1,
                borderRadius: radius.md,
                paddingVertical: space.xs,
              }}>
              {OPTIONS.map((o) => {
                const on = o.id === current;
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => choose(o.id)}
                    style={({ pressed }) => ({
                      minHeight: touch,
                      paddingHorizontal: space.lg,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.md,
                      opacity: pressed ? 0.6 : 1,
                    })}>
                    <Ionicons name={o.icon} size={20} color={on ? c.text : c.textMuted} />
                    <Txt style={{ flex: 1, fontWeight: on ? '800' : '500' }}>{t.sports.names[o.id]}</Txt>
                    {on ? <Ionicons name="checkmark" size={18} color={c.text} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
