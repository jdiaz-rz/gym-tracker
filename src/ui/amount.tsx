// Un valor con su unidad al lado, más pequeña: «5:24 min/km». Y la distancia de una salida, enorme.
import { useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

export function Amount({
  text,
  size,
  unitSize,
  strong,
  color,
  unitColor,
}: {
  /** El valor y, después de un espacio, la unidad. */
  text: string;
  size: number;
  unitSize: number;
  /** La unidad también gruesa. */
  strong?: boolean;
  color?: string;
  unitColor?: string;
}) {
  const c = useTheme();
  const at = text.indexOf(' ');
  const lineHeight = Math.round(size * (size > 40 ? 1.02 : 1.2));
  return (
    <Txt
      variant={size > 60 ? 'title' : 'number'}
      numberOfLines={1}
      adjustsFontSizeToFit
      style={{ fontSize: size, lineHeight, letterSpacing: -size * (size > 60 ? 0.035 : 0.01), color: color ?? c.text }}>
      {at < 0 ? text : text.slice(0, at)}
      {at < 0 ? null : (
        <Txt
          style={{
            fontSize: unitSize,
            lineHeight,
            letterSpacing: 0,
            fontWeight: strong ? '600' : '400',
            color: unitColor ?? c.textMuted,
          }}>
          {`\u2009${text.slice(at)}`}
        </Txt>
      )}
    </Txt>
  );
}

/** Lo que cabe en el celular más angosto: con más cifras, un poco más pequeño. */
export function hugeSize(text: string, size: number): number {
  const digits = text.split(' ')[0].length;
  return Math.round(size * (digits <= 4 ? 1 : digits === 5 ? 0.86 : 0.72));
}
