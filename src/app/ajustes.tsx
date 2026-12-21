// Ajustes como una lista de apartados: cada fila muestra cómo está y al tocarla se abre su pantalla.
import { type Href, router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getBackupStatus } from '@/db/backup';
import { getActiveRoutine } from '@/db/routine';
import { getSetting } from '@/db/settings';
import { localDate } from '@/domain/logging';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { agoText } from '@/ui/backup-section';
import { Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';

type Status = {
  routine: string | null;
  prefill: boolean;
  ask: boolean;
  calendarSimple: boolean;
  lastBackup: string | null;
};

export default function SettingsScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const rest = useRestTimer();
  const today = localDate(new Date());
  const [s, setS] = useState<Status | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([
        getActiveRoutine(db),
        getSetting(db, 'suggest_prefill'),
        getSetting(db, 'today_changes_ask'),
        getSetting(db, 'calendar_simple'),
        getBackupStatus(db, today),
      ]).then(([routine, prefill, ask, simple, backup]) => {
        if (!alive) return;
        setS({
          routine: routine?.name ?? null,
          prefill: prefill !== '0',
          ask: ask !== '0',
          calendarSimple: simple === '1',
          lastBackup: backup.lastBackup,
        });
      });
      return () => {
        alive = false;
      };
    }, [db, today]),
  );

  const rows: { title: string; detail: string; warn?: boolean; href: Href }[] = [
    { title: 'Rutina', detail: s?.routine ?? 'Mis rutinas', href: '/mis-rutinas' },
    {
      title: 'Descanso',
      detail: rest.autostart ? 'Empieza solo al guardar una serie' : 'Empieza al tocar «Descansar»',
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'descanso' } },
    },
    {
      title: 'Sugerencia de peso',
      detail: s?.prefill === false ? 'Solo muestra el consejo' : 'Pone el peso sugerido',
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'sugerencia' } },
    },
    {
      title: 'Cambios de hoy',
      detail: s?.ask === false ? 'Solo hoy, sin preguntar' : 'Pregunta si van a la rutina',
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'cambios-hoy' } },
    },
    {
      title: 'Calendario',
      detail: s?.calendarSimple ? 'Solo entrenado y descanso' : 'Todos los colores',
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'calendario' } },
    },
    {
      title: 'Avisos',
      detail: 'Vibración y notificación del descanso',
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'avisos' } },
    },
    {
      title: 'Copia de seguridad',
      detail: s?.lastBackup ? `Última copia: ${agoText(s.lastBackup, today)}` : 'Todavía no has hecho una copia',
      warn: s !== null && !s.lastBackup,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'copia' } },
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}>
      <Card style={{ paddingHorizontal: space.lg }}>
        {rows.map((r, i) => (
          <Pressable
            key={r.title}
            accessibilityRole="button"
            onPress={() => router.push(r.href)}
            style={({ pressed }) => ({
              minHeight: touch + space.lg,
              paddingVertical: space.md,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: c.border,
              opacity: pressed ? 0.6 : 1,
            })}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontWeight: '700' }}>{r.title}</Txt>
              <Txt variant="small" style={{ color: r.warn ? c.warning : c.textMuted }} numberOfLines={1}>
                {r.detail}
              </Txt>
            </View>
            <Txt style={{ color: c.textFaint, fontSize: 22 }}>›</Txt>
          </Pressable>
        ))}
      </Card>
    </ScrollView>
  );
}
