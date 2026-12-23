// Menú de arriba a la izquierda para cambiar de deporte: el icono del deporte abre un panel con todos.
// La app recuerda el último.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { saveSport } from '@/db/outings';
import { getActiveRoutine } from '@/db/routine';
import { OUTING_SPORTS, type SportId } from '@/domain/sports';
import { useT } from '@/i18n';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { setSport } from '@/ui/current-sport';
import { Icon } from '@/ui/icon';
import { IconButton, Txt } from '@/ui/primitives';

const OPTIONS = [{ id: 'gym', icon: 'gym' }, ...OUTING_SPORTS] as const;

export function SportMenu({ current }: { current: SportId }) {
  const c = useTheme();
  const t = useT();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [routine, setRoutine] = useState<string | null>(null);

  const show = () => {
    setOpen(true);
    getActiveRoutine(db).then((r) => setRoutine(r?.name ?? null));
  };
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
        onPress={show}
        hitSlop={4}
        style={({ pressed }) => ({
          height: 44,
          paddingHorizontal: space.sm,
          borderRadius: radius.md,
          backgroundColor: c.surfaceRaised,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Icon name={OPTIONS.find((o) => o.id === current)?.icon ?? 'gym'} size={28} />
        <Icon name="down" size={16} color={c.textMuted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.sports.menu.close}
            onPress={() => setOpen(false)}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(6,6,6,0.78)' }}
          />
          <View
            style={[contentWidth, { marginTop: insets.top + space.md, paddingHorizontal: space.md }]}
            pointerEvents="box-none">
            <View
              accessibilityViewIsModal
              style={{
                padding: space.sm,
                paddingBottom: 18,
                gap: space.sm,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: '#333333',
                backgroundColor: c.surfaceRaised,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.md }}>
                <Txt accessibilityRole="header" variant="heading" style={{ flex: 1 }}>
                  {t.sports.menu.title}
                </Txt>
                <IconButton icon="close" label={t.sports.menu.close} onPress={() => setOpen(false)} />
              </View>
              {OPTIONS.map((o) => {
                const on = o.id === current;
                const detail = o.id === 'gym' ? routine : null;
                return (
                  <Pressable
                    key={o.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => choose(o.id)}
                    style={({ pressed }) => ({
                      minHeight: on ? 92 : 76,
                      paddingHorizontal: space.lg,
                      paddingVertical: space.md,
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: on ? c.accent : c.border,
                      backgroundColor: on ? c.accent : 'transparent',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: space.lg,
                      opacity: pressed ? 0.7 : 1,
                    })}>
                    <Icon name={o.icon} size={touch - 4} mono={on} color={on ? c.onAccent : c.text} />
                    <View style={{ flex: 1 }}>
                      <Txt variant="heading" style={{ color: on ? c.onAccent : c.text }}>
                        {t.sports.names[o.id]}
                      </Txt>
                      {detail ? (
                        <Txt variant="small" numberOfLines={2} style={{ color: on ? c.onAccentMuted : c.textMuted }}>
                          {detail}
                        </Txt>
                      ) : null}
                    </View>
                    {on ? <Icon name="check" color={c.onAccent} mono /> : null}
                  </Pressable>
                );
              })}
              <Txt variant="small" muted style={{ marginTop: space.sm, marginHorizontal: space.md }}>
                {t.sports.menu.note}
              </Txt>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
