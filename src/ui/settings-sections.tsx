// Las pantallas de cada apartado de Ajustes: descanso, sugerencia de peso, cambios de hoy, calendario y avisos.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, View } from 'react-native';

import { getSetting, setSetting } from '@/db/settings';
import { space, useTheme } from '@/theme';
import { useCalendarPrefs } from '@/ui/calendar-prefs';
import { Button, Card, Chip, Txt } from '@/ui/primitives';
import { testRestAlert } from '@/ui/rest-alerts';
import { useRestTimer } from '@/ui/rest-timer';

/** Un ajuste de sí/no guardado en la tabla de ajustes ('0' = no; cualquier otro valor o nada = sí). */
function useFlag(key: string): [boolean | null, (value: boolean) => void] {
  const db = useSQLiteContext();
  const [value, setValue] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      getSetting(db, key).then((v) => setValue(v !== '0'));
    }, [db, key]),
  );
  const choose = (v: boolean) => {
    setValue(v);
    setSetting(db, key, v ? '1' : '0');
  };
  return [value, choose];
}

export function RestSettings() {
  const rest = useRestTimer();
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '700' }}>¿Cuándo empieza?</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="Automático" selected={rest.autostart} onPress={() => rest.setAutostart(true)} />
        <Chip label="Manual" selected={!rest.autostart} onPress={() => rest.setAutostart(false)} />
      </View>
      <Txt variant="small" muted>
        {rest.autostart ? 'Empieza al guardar una serie.' : 'Empieza al tocar «Descansar» en la hoja del ejercicio.'}
      </Txt>
      <Txt variant="small" muted>
        El tiempo de cada ejercicio se cambia en su hoja con − y +.
      </Txt>
    </Card>
  );
}

export function SuggestSettings() {
  const [prefill, choose] = useFlag('suggest_prefill');
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '700' }}>Cuando toca subir o bajar</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="Poner el peso sugerido" selected={prefill === true} onPress={() => choose(true)} />
        <Chip label="Solo mostrar el consejo" selected={prefill === false} onPress={() => choose(false)} />
      </View>
      <Txt variant="small" muted>
        {prefill === false
          ? 'Las series traen el peso de la vez anterior; el consejo tiene un botón «Usar».'
          : 'Las series ya traen el peso sugerido; lo cambias con las flechas.'}
      </Txt>
    </Card>
  );
}

export function TodaySettings() {
  const [ask, choose] = useFlag('today_changes_ask');
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '700' }}>Al cambiar el entrenamiento de hoy</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="Preguntar si va a la rutina" selected={ask === true} onPress={() => choose(true)} />
        <Chip label="Solo hoy, sin preguntar" selected={ask === false} onPress={() => choose(false)} />
      </View>
      <Txt variant="small" muted>
        {ask === false
          ? 'Los cambios quedan solo para hoy. En Editar hoy puedes pasarlos todos a tu rutina.'
          : 'Tras cada cambio puedes tocar «También en mi rutina» para que quede así siempre.'}
      </Txt>
    </Card>
  );
}

export function AlertSettings() {
  const c = useTheme();
  const [test, setTest] = useState<'idle' | 'sent' | 'denied'>('idle');
  return (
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
            Para que la pantalla se encienda con el aviso, busca en los ajustes del celular «Activar pantalla» o
            «Encender pantalla con notificaciones» (el nombre cambia según la marca).
          </Txt>
        </>
      )}
    </Card>
  );
}

export function CalendarSettings() {
  const prefs = useCalendarPrefs();
  return (
    <Card style={{ padding: space.lg, gap: space.md }}>
      <Txt style={{ fontWeight: '700' }}>Colores</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="Todos" selected={!prefs.simple} onPress={() => prefs.chooseSimple(false)} />
        <Chip label="Solo entrenado y descanso" selected={prefs.simple} onPress={() => prefs.chooseSimple(true)} />
      </View>
      <Txt variant="small" muted>
        {prefs.simple
          ? 'Los días hechos en parte cuentan como entrenados y los saltados como descanso.'
          : 'Se distinguen los días completos, en parte, saltados y de descanso.'}
      </Txt>
      <Txt style={{ fontWeight: '700' }}>El mes en Progreso</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="Cuadros" selected={!prefs.dots} onPress={() => prefs.chooseDots(false)} />
        <Chip label="Puntitos" selected={prefs.dots} onPress={() => prefs.chooseDots(true)} />
      </View>
      <Txt variant="small" muted>
        También lo cambias desde el mismo calendario.
      </Txt>
    </Card>
  );
}
