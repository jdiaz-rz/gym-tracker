// Piezas que se repiten en varias pantallas: la barra de una molestia, el aviso en ámbar, el panel que flota, el botón
// sin borde y los renglones para elegir.
import type { ReactNode } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import type { Muscle } from '@/domain/anatomy';
import { ZoneContext, radius, space, touch, useTheme } from '@/theme';
import { BodyPair } from '@/ui/body-mini';
import { Icon, type IconName } from '@/ui/icon';
import { Card, CARD_BLEED, CheckMark, IconButton, Txt } from '@/ui/primitives';

const LEVELS = Array.from({ length: 10 }, (_, i) => i);

/** Una molestia del 1 al 10, en diez trozos. */
export function LevelBar({ level, style }: { level: number; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return (
    <View style={[{ flexDirection: 'row', gap: 3 }, style]}>
      {LEVELS.map((i) => (
        <View
          key={i}
          style={{ flex: 1, height: 8, borderRadius: 2, backgroundColor: i < level ? c.warning : c.tone('#333333') }}
        />
      ))}
    </View>
  );
}

/** Aviso con su triángulo. */
export function Warning({
  children,
  size = 22,
  style,
}: {
  children: ReactNode;
  /** El del triángulo. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  return (
    <View style={[{ flexDirection: 'row', gap: size > 20 ? 10 : 6 }, style]}>
      <Icon name="urgent" size={size} color={c.warning} mono />
      <Txt variant="small" style={{ flex: 1, color: c.warning }}>
        {children}
      </Txt>
    </View>
  );
}

/** Lo que se abre encima de la pantalla o en medio de ella: un panel más claro, con su raya alrededor. */
export function FloatPanel({
  title,
  icon,
  aside,
  note,
  onClose,
  closeLabel = '',
  big,
  inset,
  style,
  children,
}: {
  title: string;
  icon?: IconName;
  /** En gris, a la derecha del título. */
  aside?: string;
  /** En gris, debajo del título. */
  note?: string;
  /** Con la ✕ a la derecha del título. */
  onClose?: () => void;
  closeLabel?: string;
  /** El de una ventana: con más aire y el título más grande. */
  big?: boolean;
  inset?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const c = useTheme();
  return (
    <Card
      inset={inset}
      style={[
        { padding: space.lg, backgroundColor: c.floating, borderWidth: 1, borderColor: c.tone('#333333') },
        big ? { paddingTop: 22, borderRadius: 24 } : null,
        style,
      ]}>
      <View style={{ minHeight: onClose ? 44 : 0, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        {icon ? <Icon name={icon} size={34} /> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Txt
            accessibilityRole="header"
            variant="heading"
            style={[{ letterSpacing: 0 }, big ? { fontSize: 24, lineHeight: 29 } : null]}>
            {title}
          </Txt>
          {note ? (
            <Txt variant="small" muted>
              {note}
            </Txt>
          ) : null}
        </View>
        {aside ? (
          <Txt variant="small" muted style={{ maxWidth: '55%', textAlign: 'right' }}>
            {aside}
          </Txt>
        ) : null}
        {onClose ? (
          <View style={{ marginRight: -space.md }}>
            <IconButton icon="close" label={closeLabel} onPress={onClose} />
          </View>
        ) : null}
      </View>
      <ZoneContext value="float">{children}</ZoneContext>
    </Card>
  );
}

/** La salida discreta: solo el texto. */
export function TextButton({ title, small, onPress }: { title: string; small?: boolean; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: small ? 44 : touch,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Txt variant={small ? 'small' : 'body'} style={{ fontWeight: '600', color: c.textSoft, textAlign: 'center' }}>
        {title}
      </Txt>
    </Pressable>
  );
}

/** Una opción corta, suelta en la pantalla. Clara cuando está elegida. */
export function PillChoice({ title, on, onPress }: { title: string; on: boolean; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: space.lg,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: on ? c.text : c.tone('#3D3D3D'),
        backgroundColor: on ? c.text : 'transparent',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
      })}>
      <Txt variant="small" style={{ fontWeight: '600', color: on ? c.background : c.text }}>
        {title}
      </Txt>
    </Pressable>
  );
}

/** Con visto: esto está bien. */
export function Sure({ children }: { children: string }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <CheckMark on size={28} />
      <Txt style={{ flex: 1, fontWeight: '600', color: c.text }}>{children}</Txt>
    </View>
  );
}

/** El icono de un renglón dentro de su cuadro. */
export function IconBox({ icon, dim }: { icon: IconName; dim?: boolean }) {
  const c = useTheme();
  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: radius.md,
        backgroundColor: c.panel,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={icon} size={26} color={dim ? c.textFaint : undefined} mono={dim} />
    </View>
  );
}

/** Una acción con su explicación. Apagada, dice por qué en `note`. */
export function OptionRow({
  icon,
  title,
  text,
  note,
  plain,
  disabled,
  onPress,
}: {
  icon: IconName;
  title: string;
  text: string;
  /** El icono suelto, sin su cuadro. */
  plain?: boolean;
  note?: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: space.lg,
        flexDirection: 'row',
        gap: space.lg,
        opacity: pressed ? 0.6 : 1,
      })}>
      {plain ? (
        <View style={{ alignSelf: 'center' }}>
          <Icon name={icon} size={26} />
        </View>
      ) : (
        <IconBox icon={icon} dim={disabled} />
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="subheading" style={disabled ? { color: c.textFaint } : null}>
          {title}
        </Txt>
        <Txt variant="small" style={{ color: disabled ? c.textFaint : c.textMuted }}>
          {text}
        </Txt>
        {note ? (
          <Txt variant="small" muted style={{ marginTop: 3 }}>
            {note}
          </Txt>
        ) : null}
      </View>
      {disabled ? null : (
        <View style={{ alignSelf: 'center' }}>
          <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
        </View>
      )}
    </Pressable>
  );
}

/** Un renglón de un menú: su icono, el texto y la flecha. */
export function MenuRow({
  icon,
  title,
  detail,
  first,
  end = 'forward',
  disabled,
  onPress,
}: {
  icon?: IconName;
  title: string;
  detail?: string;
  /** El primero va sin raya encima. */
  first?: boolean;
  /** Icono de la derecha: qué pasa al tocarlo. */
  end?: IconName;
  disabled?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 60,
        paddingVertical: detail ? space.md : 6,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.tone('#2A2A2A'),
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.lg,
        opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
      })}>
      {icon ? <Icon name={icon} size={28} /> : null}
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{title}</Txt>
        {detail ? (
          <Txt variant="small" style={{ color: c.textMuted }}>
            {detail}
          </Txt>
        ) : null}
      </View>
      {end === 'forward' ? <Icon name={end} size={20} color={c.tone('#8F8F8F')} /> : <Icon name={end} size={24} />}
    </Pressable>
  );
}

/** El número de un paso o de un turno. */
export function NumberBox({ n, on, size = 30 }: { n: number; /** En rojo. */ on: boolean; size?: number }) {
  const c = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size / 3),
        backgroundColor: on ? c.accent : c.tone('#2A2A2A'),
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Txt
        style={{
          fontSize: size / 2,
          lineHeight: size / 2 + 5,
          fontWeight: '600',
          color: on ? c.onAccent : c.tone('#FFFFFF'),
        }}>
        {n}
      </Txt>
    </View>
  );
}

/** Un día que se puede elegir, con los músculos que trabaja. */
export function DayPick({
  name,
  detail,
  warn,
  more,
  lit,
  disabled,
  onPress,
}: {
  name: string;
  detail: string;
  /** `detail` en ámbar. */
  warn?: boolean;
  more?: string;
  lit: Set<Muscle>;
  disabled?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 92,
        paddingVertical: space.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="heading" style={{ fontSize: 19, lineHeight: 24 }}>
          {name}
        </Txt>
        <Txt variant="small" style={{ color: warn ? c.warning : c.textMuted }}>
          {detail}
        </Txt>
        {more ? (
          <Txt variant="small" muted>
            {more}
          </Txt>
        ) : null}
      </View>
      <BodyPair lit={lit} />
      <Icon name="forward" size={20} color={c.tone('#8F8F8F')} />
    </Pressable>
  );
}

/** Tan ancho como los paneles, para un botón suelto entre ellos. */
export function Wide({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <View style={[{ marginHorizontal: -CARD_BLEED }, style]}>{children}</View>;
}
