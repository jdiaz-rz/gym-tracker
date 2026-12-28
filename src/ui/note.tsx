// Notas del entreno: el campo para escribir una, la de otra vez en la hoja de un ejercicio y la del día.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { type PastNote, getDayNote, saveDayNote } from '@/db/notes';
import { longDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { Field } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { Button, Card, Txt } from '@/ui/primitives';
import { LinkRow } from '@/ui/rows';
import { UndoLine } from '@/ui/undo-line';

const MAX = 200;

/** Cerrada se lee y se toca para corregirla; sin texto es un renglón para agregarla. */
export function NoteField({
  text,
  label,
  example,
  hint,
  written,
  inset,
  onChange,
  style,
}: {
  text: string;
  label: string;
  example: string;
  hint?: string;
  /** Solo la que ya se escribió: no ofrece agregar una. */
  written?: boolean;
  /** Dentro de un panel. */
  inset?: boolean;
  /** Se llama con cada letra: al salir con el teclado abierto no se pierde nada. */
  onChange: (text: string) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.notes;
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <View style={[{ gap: space.sm }, style]}>
        <Field
          label={label}
          value={text}
          onChangeText={onChange}
          placeholder={example}
          multiline
          maxLength={MAX}
          autoFocus
          accessibilityLabel={label}
        />
        {hint ? (
          <Txt variant="small" muted>
            {hint}
          </Txt>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {text.trim() ? (
            <View style={{ flex: 1 }}>
              <Button
                tight
                kind="secondary"
                title={k.remove}
                onPress={() => {
                  onChange('');
                  setOpen(false);
                }}
              />
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <Button tight kind="filled" title={k.save} onPress={() => setOpen(false)} />
          </View>
        </View>
      </View>
    );
  }
  if (!text.trim()) {
    if (written) return null;
    return (
      <View style={style}>
        <LinkRow icon="edit" title={k.add} onPress={() => setOpen(true)} />
      </View>
    );
  }
  return (
    <Card inset={inset} style={[inset && { backgroundColor: c.panel, borderRadius: radius.md }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint={k.edit}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          paddingVertical: 14,
          paddingHorizontal: inset ? 14 : space.lg,
          flexDirection: 'row',
          gap: space.md,
          opacity: pressed ? 0.7 : 1,
        })}>
        <View style={{ flex: 1 }}>
          <Txt variant="small" muted>
            {label}
          </Txt>
          <Txt>{text.trim()}</Txt>
        </View>
        <Icon name="edit" size={22} />
      </Pressable>
    </Card>
  );
}

/** Lo anotado otra vez en este ejercicio, antes de las series. */
export function PastNotes({ notes, onKeep }: { notes: PastNote[]; onKeep: (date: string, keep: boolean) => void }) {
  const t = useT();
  const k = t.notes;
  return notes.map((n) => (
    <Card key={n.date} style={{ marginTop: space.md, paddingVertical: 14, paddingHorizontal: space.lg, gap: 2 }}>
      <Txt variant="small" muted>
        {k.from(longDate(n.date, t))}
      </Txt>
      <Txt>{n.text}</Txt>
      {n.kept ? (
        <UndoLine text={k.kept} onUndo={() => onKeep(n.date, false)} style={{ marginBottom: -space.sm }} />
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => onKeep(n.date, true)}
          style={({ pressed }) => ({
            alignSelf: 'flex-start',
            minHeight: 48,
            marginBottom: -space.sm,
            paddingRight: space.lg,
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}>
          <Txt variant="small" style={{ fontWeight: '600', textDecorationLine: 'underline' }}>
            {k.keep}
          </Txt>
        </Pressable>
      )}
    </Card>
  ));
}

export function DayNote({ date, written, style }: { date: string; written?: boolean; style?: StyleProp<ViewStyle> }) {
  const db = useSQLiteContext();
  const t = useT();
  const [text, setText] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getDayNote(db, date).then((v) => alive && setText(v));
      return () => {
        alive = false;
      };
    }, [db, date]),
  );
  if (text === null) return null;
  return (
    <NoteField
      text={text}
      label={t.notes.day}
      example={t.notes.dayExample}
      hint={t.notes.dayNext}
      written={written}
      onChange={(v) => {
        setText(v);
        saveDayNote(db, date, v);
      }}
      style={style}
    />
  );
}
