import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, View } from 'react-native';

import { getSetting, setSetting } from '@/db/settings';
import { contentWidth, space, useTheme } from '@/theme';
import { BackupSection } from '@/ui/backup-section';
import { Button, Card, Chip, SectionLabel, Txt } from '@/ui/primitives';
import { testRestAlert } from '@/ui/rest-alerts';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';

// Ajustes de la app: descanso, sugerencia de peso, cambios de hoy, avisos y copia de seguridad.
export default function SettingsScreen() {
  const c = useTheme();
  const rest = useRestTimer();
  const [test, setTest] = useState<'idle' | 'sent' | 'denied'>('idle');
  const db = useSQLiteContext();
  const [askToday, setAskToday] = useState<boolean | null>(null);
  const [prefill, setPrefill] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, 'today_changes_ask').then((v) => setAskToday(v !== '0'));
      getSetting(db, 'suggest_prefill').then((v) => setPrefill(v !== '0'));
    }, [db]),
  );
  const choosePrefill = (value: boolean) => {
    setPrefill(value);
    setSetting(db, 'suggest_prefill', value ? '1' : '0');
  };
  const chooseAsk = (value: boolean) => {
    setAskToday(value);
    setSetting(db, 'today_changes_ask', value ? '1' : '0');
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}>
      <SectionLabel>Rutina</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt muted>Cambia de rutina, edítala o crea una nueva.</Txt>
        <Button title="Mis rutinas" kind="secondary" onPress={() => router.push('/mis-rutinas')} />
      </Card>

      <SectionLabel>Descanso</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt style={{ fontWeight: '700' }}>¿Cuándo empieza?</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <Chip label="Automático" selected={rest.autostart} onPress={() => rest.setAutostart(true)} />
          <Chip label="Manual" selected={!rest.autostart} onPress={() => rest.setAutostart(false)} />
        </View>
        <Txt variant="small" muted>
          {rest.autostart
            ? 'Automático: empieza al guardar una serie.'
            : 'Manual: empieza al tocar "Descansar" en la hoja del ejercicio.'}
        </Txt>
        <Txt variant="small" muted>
          El tiempo de cada ejercicio se elige en su hoja con − y +, y se recuerda para la próxima vez.
        </Txt>
      </Card>

      <SectionLabel>Sugerencia de peso</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt style={{ fontWeight: '700' }}>Cuando toca subir o bajar</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <Chip label="Poner el peso sugerido" selected={prefill === true} onPress={() => choosePrefill(true)} />
          <Chip label="Solo mostrar el consejo" selected={prefill === false} onPress={() => choosePrefill(false)} />
        </View>
        <Txt variant="small" muted>
          {prefill === false
            ? 'Las series traen el peso de la vez anterior; el consejo tiene un botón "Usar" para poner el sugerido.'
            : 'Las series ya traen el peso sugerido; si no lo quieres, lo cambias con las flechas.'}
        </Txt>
      </Card>

      <SectionLabel>Cambios de hoy</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt style={{ fontWeight: '700' }}>Al cambiar el entrenamiento de hoy</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          <Chip label="Preguntar si va a la rutina" selected={askToday === true} onPress={() => chooseAsk(true)} />
          <Chip label="Solo hoy, sin preguntar" selected={askToday === false} onPress={() => chooseAsk(false)} />
        </View>
        <Txt variant="small" muted>
          {askToday === false
            ? 'Los cambios quedan solo para hoy. En Editar hoy tienes un botón para pasarlos todos a tu rutina.'
            : 'Después de cada cambio puedes tocar "También en mi rutina" para que quede así siempre.'}
        </Txt>
      </Card>

      <SectionLabel>Avisos</SectionLabel>
      <Card style={{ padding: space.lg, gap: space.md }}>
        <Txt muted>
          10 segundos antes del final el celular vibra corto, y al terminar vibra largo. Con la app cerrada o el celular
          bloqueado llega una notificación.
        </Txt>
        {Platform.OS === 'web' ? (
          <Txt variant="small" style={{ color: c.warning }}>
            En el navegador no hay avisos con la app cerrada; en el celular sí.
          </Txt>
        ) : (
          <>
            <Button
              kind="secondary"
              title="Probar aviso (llega en 10 s)"
              onPress={async () => setTest((await testRestAlert()) ? 'sent' : 'denied')}
            />
            {test === 'sent' ? (
              <Txt variant="small" muted>
                Bloquea el celular ahora y espera el aviso.
              </Txt>
            ) : test === 'denied' ? (
              <Txt variant="small" style={{ color: c.warning }}>
                Las notificaciones están desactivadas. Actívalas en los ajustes del celular para esta app.
              </Txt>
            ) : null}
            <Txt variant="small" muted>
              Para que la pantalla se encienda con el aviso, en tu celular busca en Ajustes &quot;Pantalla de
              bloqueo&quot; o &quot;Notificaciones&quot; la opción &quot;Activar pantalla&quot; o &quot;Encender
              pantalla con notificaciones&quot; (el nombre cambia según la marca).
            </Txt>
          </>
        )}
      </Card>

      <SectionLabel>Copia de seguridad</SectionLabel>
      <BackupSection />
    </ScrollView>
  );
}
