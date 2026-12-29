// Notas del entreno: el campo para escribir una, la de otra vez en la hoja de un ejercicio y la del día.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { type PastNote, getDayNote, saveDayNote } from '@/db/notes';
import { longDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { DoneCard } from '@/ui/done-card';
import { Field } from '@/ui/fields';
import { Icon } from '@/ui/icon';
import { Button, Card, IconButton, Txt } from '@/ui/primitives';
import { LinkRow } from '@/ui/rows';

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
  const t = useT();
  const k = t.notes;
  const [open, setOpen] = useState(false);
  if (open) {
    return (
      <Card
        inset={inset}
        style={[{ padding: inset ? 0 : space.lg, gap: space.sm }, inset && { backgroundColor: 'transparent' }, style]}>
        <Txt accessibilityRole="header" variant="subheading">
          {label}
        </Txt>
        <Field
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
        <View style={{ marginTop: space.xs, flexDirection: 'row', gap: space.sm }}>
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
          <View style={{ flex: 1.4 }}>
            <Button tight title={k.save} onPress={() => setOpen(false)} />
          </View>
        </View>
      </Card>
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
    <NoteCard
      label={label}
      text={text.trim()}
      inset={inset}
      style={style}
      action={<IconButton icon="edit" size={22} label={k.edit} onPress={() => setOpen(true)} />}
    />
  );
}

/** La última nota de otro día en este ejercicio, antes de las series. Quitada, queda «Deshacer» hasta salir. */
export function LastNote({ note, onHide }: { note: PastNote | null; onHide: (hidden: boolean) => void }) {
  const t = useT();
  const k = t.notes;
  // Una que ya venía quitada no se menciona.
  const [removed, setRemoved] = useState(false);
  if (!note || (note.hidden && !removed)) return null;
  if (note.hidden) {
    return (
      <DoneCard title={k.removed} note={k.removedNote} onUndo={() => onHide(false)} style={{ marginTop: space.md }} />
    );
  }
  return (
    <NoteCard
      label={k.from(longDate(note.date, t))}
      text={note.text}
      style={{ marginTop: space.md }}
      action={
        <IconButton
          icon="trash"
          size={22}
          label={k.takeOut}
          onPress={() => {
            setRemoved(true);
            onHide(true);
          }}
        />
      }
    />
  );
}

/** Una nota ya escrita, con su hoja y lo que se puede hacer con ella. */
function NoteCard({
  label,
  text,
  action,
  inset,
  style,
}: {
  label: string;
  text: string;
  action: ReactNode;
  inset?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  return (
    <Card
      inset={inset}
      style={[
        {
          paddingVertical: 14,
          paddingLeft: inset ? 14 : space.lg,
          paddingRight: space.sm,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
        },
        inset && { backgroundColor: c.panel, borderRadius: radius.md },
        style,
      ]}>
      {inset ? null : <Icon name="note" size={26} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="small" muted>
          {label}
        </Txt>
        <Txt variant={inset ? 'body' : 'subheading'}>{text}</Txt>
      </View>
      {action}
    </Card>
  );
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
