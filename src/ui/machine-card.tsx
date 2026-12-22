// Foto y ajustes de la máquina de una variante.
// - Sin nada guardado: solo un enlace para agregarlos.
// - Con algo guardado: la foto (se abre en grande con zoom), el resumen "Asiento 4 · Respaldo 2" y la nota.
// - Editando: tomar/elegir/eliminar la foto, niveles con flechas (vacíos permitidos), ajustes propios y nota.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { type MachineInfo, getMachineInfo, setMachineNote, setMachinePhoto, setMachineSettings } from '@/db/machine';
import { type MachineSetting, newSettingName, settingLabel, settingsSummary, stepLevel } from '@/domain/machine';
import { radius, space, touch, useTheme } from '@/theme';
import { type PhotoSource, pickPhoto } from '@/ui/photo-files';
import { Button, Field, Txt } from '@/ui/primitives';

const PHOTO_HEIGHT = 180;

export function MachineCard({
  variantId,
  onInfo,
}: {
  variantId: string;
  /** Avisa lo guardado al cargar y con cada cambio (lo usa el 3D). */
  onInfo?: (info: MachineInfo) => void;
}) {
  const t = useT();
  const m = t.session.machine;
  const db = useSQLiteContext();
  const c = useTheme();
  const [info, setInfo] = useState<MachineInfo | null>(null);
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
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

  useEffect(() => {
    if (info) onInfo?.(info);
  }, [info, onInfo]);

  if (!info) return null;
  const reload = () => setVersion((v) => v + 1);
  const summary = settingsSummary(info.settings, t);
  const hasSomething =
    info.photo !== null || info.note !== '' || info.settings.some((s) => s.custom || s.level !== null);

  if (!editing && !hasSomething) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => setEditing(true)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch }}>
        <Ionicons name="camera-outline" size={20} color={c.textMuted} />
        <Txt variant="small" muted>
          {m.add}
        </Txt>
      </Pressable>
    );
  }

  const photo = info.photo ? (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={m.seePhoto}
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
  ) : null;

  if (!editing) {
    return (
      <View style={{ gap: space.sm }}>
        {photo}
        {summary ? <Txt style={{ fontWeight: '700' }}>{summary}</Txt> : null}
        {info.note ? <Txt muted>{info.note}</Txt> : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => setEditing(true)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch }}>
          <Ionicons name="create-outline" size={18} color={c.textMuted} />
          <Txt variant="small" muted>
            {m.edit}
          </Txt>
        </Pressable>
      </View>
    );
  }

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(t.common.couldNot(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };

  const choose = (source: PhotoSource) =>
    run(async () => {
      const base64 = await pickPhoto(source);
      if (base64 === null) return;
      await setMachinePhoto(db, variantId, base64, new Date().toISOString());
      reload();
    });

  const removePhoto = () =>
    run(async () => {
      if (!confirmRemove) return setConfirmRemove(true);
      setConfirmRemove(false);
      await setMachinePhoto(db, variantId, null, new Date().toISOString());
      reload();
    });

  const saveSettings = async (list: MachineSetting[]) => {
    setInfo({ ...info, settings: list });
    await setMachineSettings(db, variantId, list);
  };
  const step = (i: number, delta: 1 | -1) =>
    saveSettings(info.settings.map((s, j) => (j === i ? { ...s, level: stepLevel(s.level, delta) } : s)));
  const removeSetting = (i: number) => saveSettings(info.settings.filter((_, j) => j !== i));
  const addSetting = () => {
    const name = newSettingName(adding ?? '', info.settings);
    if (!name) return setError(m.badSetting);
    setError(null);
    setAdding(null);
    saveSettings([...info.settings, { name, level: null, custom: true }]);
  };

  const saveNote = async () => {
    if (note.trim() === info.note) return;
    await setMachineNote(db, variantId, note);
    reload();
  };
  const done = () =>
    run(async () => {
      await saveNote();
      setAdding(null);
      setConfirmRemove(false);
      setEditing(false);
    });

  return (
    <View style={{ gap: space.sm }}>
      {photo}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            kind="secondary"
            title={info.photo ? m.otherPhoto : m.takePhoto}
            disabled={busy}
            onPress={() => choose('camera')}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button kind="secondary" title={m.fromGallery} disabled={busy} onPress={() => choose('library')} />
        </View>
      </View>
      {info.photo ? (
        <Button
          kind="secondary"
          title={confirmRemove ? m.confirmRemove : m.removePhoto}
          disabled={busy}
          onPress={removePhoto}
        />
      ) : null}

      <Txt variant="label" muted style={{ marginTop: space.sm }}>
        {m.settings}
      </Txt>
      {info.settings.map((s, i) => (
        <View key={s.name} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Txt style={{ flex: 1 }} numberOfLines={2}>
            {settingLabel(s, t)}
          </Txt>
          <StepButton icon="chevron-down" label={m.down(settingLabel(s, t))} onPress={() => step(i, -1)} />
          <View
            style={{
              width: 44,
              height: 40,
              borderRadius: radius.sm,
              backgroundColor: c.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <Txt style={{ fontWeight: '700', color: s.level === null ? c.textFaint : c.text }}>{s.level ?? '–'}</Txt>
          </View>
          <StepButton icon="chevron-up" label={m.up(settingLabel(s, t))} onPress={() => step(i, 1)} />
          {s.custom ? (
            <StepButton icon="close" label={m.remove(s.name)} faint onPress={() => removeSetting(i)} />
          ) : (
            <View style={{ width: 36 }} />
          )}
        </View>
      ))}
      {adding === null ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setAdding('')}
          style={{ minHeight: touch, justifyContent: 'center' }}>
          <Txt variant="small" muted>
            {m.addSetting}
          </Txt>
        </Pressable>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Field
              value={adding}
              onChangeText={setAdding}
              onSubmitEditing={addSetting}
              placeholder={m.settingExample}
              maxLength={30}
              autoFocus
              accessibilityLabel={m.newSettingName}
            />
          </View>
          <Button title={m.addButton} onPress={addSetting} />
        </View>
      )}

      <Field
        label={m.notes}
        value={note}
        // Se guarda mientras se escribe: al salir con el teclado abierto no siempre avisa que terminó.
        onChangeText={(v) => {
          setNote(v);
          setMachineNote(db, variantId, v);
        }}
        onEndEditing={saveNote}
        onBlur={saveNote}
        placeholder={m.notesExample}
        multiline
        maxLength={200}
      />

      {error ? (
        <Txt variant="small" style={{ color: c.warning }}>
          {error}
        </Txt>
      ) : null}
      <Button title={t.common.done} disabled={busy} onPress={done} />
    </View>
  );
}

function StepButton({
  icon,
  label,
  faint,
  onPress,
}: {
  icon: 'chevron-up' | 'chevron-down' | 'close';
  label: string;
  faint?: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 36,
        height: 40,
        borderRadius: radius.sm,
        borderWidth: faint ? 0 : 1,
        borderColor: c.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}>
      <Ionicons name={icon} size={20} color={faint ? c.textFaint : c.text} />
    </Pressable>
  );
}
