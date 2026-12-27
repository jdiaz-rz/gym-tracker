// Una de las otras series de hoy: tocarla la pone en grande para anotarla o corregirla.
import { Pressable, View } from 'react-native';

import { setText } from '@/domain/logging';
import { holdText } from '@/domain/timed';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { holding } from '@/ui/hold-menu';
import { CheckMark, Txt } from '@/ui/primitives';
import type { SetItem } from '@/ui/set-entry';

export function SetLine({
  item,
  plan,
  onPress,
  onHold,
}: {
  item: SetItem;
  /** Lo que toca, en palabras: «10–12 reps». */
  plan: string;
  onPress: () => void;
  onHold?: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.session.entry;
  const { saved, warmup, number, variant, typed, initial } = item;
  const shown = typed ?? initial;
  const written = saved || (typed !== null && typed.reps.trim() !== '');
  const value = written
    ? setText(shown.load.trim(), variant.unit, (variant.timed ? holdText : String)(shown.reps.trim()), t, variant.timed)
    : warmup
      ? ''
      : plan;
  const rir = written && shown.rir.trim() ? k.rirShort(shown.rir.trim()) : '';
  const name = warmup ? k.warmup(number) : t.session.row.name(number);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${value}${rir}${typed && written ? `. ${k.notSaved}` : ''}`}
      onPress={onPress}
      {...holding(onHold)}
      style={({ pressed }) => ({
        minHeight: 50,
        borderTopWidth: 1,
        borderTopColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      {warmup ? <WarmupMark /> : <CheckMark on={saved} />}
      <View style={{ flex: 1 }}>
        <Txt style={{ color: saved ? c.text : c.textMuted }}>{name}</Txt>
        {typed && written ? (
          <Txt variant="small" style={{ color: c.warning }}>
            {k.notSaved}
          </Txt>
        ) : null}
      </View>
      <Txt style={{ fontWeight: saved ? '500' : '400', color: written ? c.text : c.textMuted }}>
        {value}
        {rir ? <Txt muted>{rir}</Txt> : null}
      </Txt>
    </Pressable>
  );
}

/** Un calentamiento no lleva chulo: va con una C, porque no cuenta en las series. */
function WarmupMark() {
  const c = useTheme();
  const t = useT();
  return (
    <View
      style={{
        width: 24,
        height: 24,
        borderWidth: 1.5,
        borderColor: c.tone('#6B6B6B'),
        borderRadius: 7,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Txt style={{ fontSize: 13, lineHeight: 16, fontWeight: '600', color: c.textSoft }}>{t.session.warmup.mark}</Txt>
    </View>
  );
}
