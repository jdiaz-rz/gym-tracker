// Foto de la máquina y nota de ajustes de una variante. Si no hay nada guardado se muestra solo un enlace
// para agregarlas; al tocar la foto se abre a pantalla completa con zoom.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { type MachineInfo, getMachineInfo, setMachineNote, setMachinePhoto } from '@/db/machine';
import { radius, space, touch, useTheme } from '@/theme';
import { type PhotoSource, pickPhoto } from '@/ui/photo-files';
import { Button, Field, Txt } from '@/ui/primitives';

const PHOTO_HEIGHT = 180;

export function MachineCard({ variantId }: { variantId: string }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const [info, setInfo] = useState<MachineInfo | null>(null);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (version < 0) return;
      let alive = true;
      getMachineInfo(db, variantId).then((i) => {
        if (!alive) return;
        setInfo(i);
        setNote(i.note);
      });
      return () => {
        alive = false;
      };
    }, [db, variantId, version]),
  );

  if (!info) return null;
  const hasSomething = info.photo !== null || info.note !== '';

  if (!hasSomething && !open) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch }}>
        <Ionicons name="camera-outline" size={20} color={c.textMuted} />
        <Txt variant="small" muted>
          Agregar foto y ajustes de la máquina
        </Txt>
      </Pressable>
    );
  }

  const choose = async (source: PhotoSource) => {
    setBusy(true);
    setError(null);
    try {
      const base64 = await pickPhoto(source);
      if (base64 !== null) {
        await setMachinePhoto(db, variantId, base64, new Date().toISOString());
        setVersion((v) => v + 1);
      }
    } catch (e) {
      setError(`No se pudo: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirmRemove) return setConfirmRemove(true);
    setConfirmRemove(false);
    await setMachinePhoto(db, variantId, null, new Date().toISOString());
    setVersion((v) => v + 1);
  };

  const saveNote = async () => {
    if (note.trim() === info.note) return;
    await setMachineNote(db, variantId, note);
    setVersion((v) => v + 1);
  };

  return (
    <View style={{ gap: space.sm }}>
      {info.photo ? (
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel="Ver la foto de la máquina en grande"
          onPress={() => router.push({ pathname: '/foto/[id]', params: { id: variantId } })}>
          <Image
            source={{ uri: info.photo }}
            style={{ height: PHOTO_HEIGHT, borderRadius: radius.md, backgroundColor: c.surface }}
            contentFit="cover"
          />
          <View
            style={{
              position: 'absolute',
              right: space.sm,
              bottom: space.sm,
              backgroundColor: 'rgba(0,0,0,0.6)',
              borderRadius: radius.md,
              padding: space.xs,
            }}>
            <Ionicons name="expand-outline" size={18} color={c.text} />
          </View>
        </Pressable>
      ) : null}

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            kind="secondary"
            title={info.photo ? 'Otra foto' : 'Tomar foto'}
            disabled={busy}
            onPress={() => choose('camera')}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button kind="secondary" title="De la galería" disabled={busy} onPress={() => choose('library')} />
        </View>
      </View>
      {info.photo ? (
        <Pressable accessibilityRole="button" onPress={remove} style={{ minHeight: touch, justifyContent: 'center' }}>
          <Txt variant="small" style={{ color: confirmRemove ? c.warning : c.textFaint }}>
            {confirmRemove ? '¿Seguro? Toca otra vez para quitar la foto' : 'Quitar la foto'}
          </Txt>
        </Pressable>
      ) : null}

      <Field
        label="Ajustes de la máquina"
        value={note}
        onChangeText={setNote}
        onEndEditing={saveNote}
        onBlur={saveNote}
        placeholder="Ej.: asiento en 4, respaldo en 2"
        multiline
        maxLength={200}
      />

      {error ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}
