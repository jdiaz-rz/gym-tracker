// Renglón de un día de rutina en una lista: cuándo cae, cómo se llama, cuánto es y los músculos que trabaja.
// El de hoy va en rojo.
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, View } from 'react-native';

import type { Muscle } from '@/domain/anatomy';
import type { DayStatus } from '@/domain/week';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyPair } from '@/ui/body-mini';
import { useHeld, useHold } from '@/ui/drag-list';
import { Icon, type IconName } from '@/ui/icon';
import { Txt } from '@/ui/primitives';

export function DayLine({
  label,
  name,
  detail,
  status,
  lit,
  icon,
  today = false,
  rest = false,
  line,
  moves,
  onPress,
}: {
  label?: string;
  name: string;
  detail?: string;
  /** Solo se dice si no está pendiente. */
  status?: DayStatus;
  /** Músculos del día; sin ellos no hay cuerpo. */
  lit?: Set<Muscle>;
  icon?: IconName;
  today?: boolean;
  /** Un día de descanso: más apagado. */
  rest?: boolean;
  /** Raya debajo. */
  line: boolean;
  /** Lo mismo que arrastrarlo, para el lector de pantalla. */
  moves?: Pick<PressableProps, 'accessibilityActions' | 'onAccessibilityAction'>;
  onPress?: () => void;
}) {
  const c = useTheme();
  const hold = useHold();
  const held = useHeld();
  const soft = today ? c.onAccentMuted : c.textMuted;
  const faded = rest || status === 'saltado' || status === 'en_parte';
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      {...hold}
      {...moves}
      style={({ pressed }) => ({
        marginHorizontal: -space.md,
        padding: space.md,
        paddingVertical: today ? 18 : 14,
        borderRadius: today ? 18 : 0,
        backgroundColor: today ? c.accent : 'transparent',
        borderBottomWidth: 1,
        borderBottomColor: line && !today && !held ? c.line : 'transparent',
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed && !held ? 0.7 : 1,
      })}>
      <View style={{ flex: 1, gap: 2 }}>
        {label ? (
          <Txt variant="small" style={{ color: soft }}>
            {label}
          </Txt>
        ) : null}
        <Txt
          variant="heading"
          style={[
            today ? { fontSize: 23, lineHeight: 29, color: c.onAccent } : { fontSize: 19, lineHeight: 24 },
            faded && !today ? { color: c.textMuted } : null,
            status === 'saltado' ? { textDecorationLine: 'line-through' } : null,
          ]}>
          {name}
        </Txt>
        {detail ? (
          <Txt variant="small" style={{ color: soft }}>
            {detail}
          </Txt>
        ) : null}
        {status && status !== 'pendiente' ? <Status status={status} onRed={today} /> : null}
      </View>
      {lit ? <BodyPair lit={lit} width={today ? 27 : 24} tone={today ? 'onRed' : 'normal'} /> : null}
      {icon ? <Icon name={icon} size={24} color={today ? c.onAccent : c.textMuted} mono={today} /> : null}
    </Pressable>
  );
}

function Status({ status, onRed }: { status: DayStatus; onRed: boolean }) {
  const c = useTheme();
  const t = useT();
  const color = onRed ? c.onAccent : status === 'hecho' ? c.text : status === 'sin_hacer' ? c.warning : c.textMuted;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {status === 'hecho' ? <DoneMark onRed={onRed} /> : null}
      <Txt variant="small" style={{ color, fontWeight: status === 'hecho' ? '600' : '400' }}>
        {t.labels.dayStatus[status]}
      </Txt>
    </View>
  );
}

/** El visto lleno: rojo, o blanco encima del rojo. */
function DoneMark({ onRed }: { onRed: boolean }) {
  const c = useTheme();
  return (
    <View
      style={{
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: onRed ? c.onAccent : c.accent,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name="check" size={13} color={onRed ? c.accent : c.onAccent} mono />
    </View>
  );
}

/** Lista de días: solo deja aire arriba y abajo. */
export function DayLines({ children }: { children: ReactNode }) {
  return <View style={{ marginTop: space.sm }}>{children}</View>;
}
