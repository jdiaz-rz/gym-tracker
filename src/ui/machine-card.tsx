// Foto y ajustes de la máquina de una variante.
// - Sin nada guardado: solo un enlace para agregarlos.
// - Con algo guardado: la foto (se abre en grande con zoom), el resumen "Asiento 4, Respaldo 2" y la nota.
// - Editando: tomar/elegir/eliminar la foto, niveles con flechas (vacíos permitidos), ajustes propios y nota.
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { type MachineInfo, getMachineInfo, setMachineNote, setMachinePhoto, setMachineSettings } from '@/db/machine';
import { type MachineSetting, newSettingName, settingLabel, settingsSummary, stepLevel } from '@/domain/machine';
import { radius, space, useTheme } from '@/theme';
import { type PhotoSource, pickPhoto } from '@/ui/photo-files';
import { Field } from '@/ui/fields';
import { Confirm } from '@/ui/confirm';
import { Button, IconButton, Txt } from '@/ui/primitives';
import { LinkRow, Tile } from '@/ui/rows';
import { Icon } from '@/ui/icon';
import { useBusy } from '@/ui/use-busy';

const PHOTO_HEIGHT = 180;

export function MachineCard({
  variantId,
  isMachine,
  onInfo,
  onEditing,
  boxed,
}: {
  variantId: string;
  isMachine: boolean;
  /** Avisa lo guardado al cargar y con cada cambio (lo usa el 3D). */
  onInfo?: (info: MachineInfo) => void;
  /** Avisa cuando se empieza y se termina de editar. */
  onEditing?: (on: boolean) => void;
  /** Dentro de un panel: el renglón de agregar no se sale y «Editar» es un botón. */
  boxed?: boolean;
}) {
  const t = useT();
  const m = t.session.machine;
  const db = useSQLiteContext();
  const c = useTheme();
  const [info, setInfo] = useState<MachineInfo | null>(null);
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useBusy();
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
  const edit = (on: boolean) => {
    setEditing(on);
    onEditing?.(on);
  };
  const summary = settingsSummary(info.settings, t);
  const hasSomething =
    info.photo !== null || info.note !== '' || info.settings.some((s) => s.custom || s.level !== null);

  if (!editing && !hasSomething) {
    return (
      <LinkRow
        wide={!boxed}
        panel={boxed ? 'abre' : undefined}
        icon="photo"
        title={isMachine ? m.addMachine : m.add}
        onPress={() => edit(true)}
      />
    );
  }

  const photo = info.photo ? (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={m.seePhoto}
      onPress={() => router.push({ pathname: '/foto/[id]', params: { id: variantId } })}>
      <Image
        source={{ uri: info.photo }}
        style={{ height: PHOTO_HEIGHT, borderRadius: 18, backgroundColor: c.surfaceRaised }}
        contentFit="cover"
      />
      <View
        style={{
          position: 'absolute',
          right: space.sm,
          bottom: space.sm,
          backgroundColor: 'rgba(0,0,0,0.6)',
          borderRadius: radius.md,
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Icon name="expand" />
      </View>
    </Pressable>
  ) : null;

  if (!editing) {
    return (
      <View style={{ gap: space.sm }}>
        {photo}
        {summary ? <Txt style={{ fontWeight: '600' }}>{summary}</Txt> : null}
        {info.note ? <Txt style={{ color: c.textSoft }}>{info.note}</Txt> : null}
        {boxed ? (
          <Button kind="secondary" icon="edit" title={m.edit} onPress={() => edit(true)} />
        ) : (
          <LinkRow wide icon="edit" title={m.edit} onPress={() => edit(true)} />
        )}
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
      edit(false);
    });

  return (
    <View style={{ gap: space.sm }}>
      {photo}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Tile
          compact
          icon="photo"
          title={info.photo ? m.otherPhoto : m.takePhoto}
          disabled={busy}
          onPress={() => choose('camera')}
        />
        <Tile compact icon="gallery" title={m.fromGallery} disabled={busy} onPress={() => choose('library')} />
        {info.photo ? (
          <Tile compact icon="trash" title={m.removePhoto} disabled={busy} onPress={() => setConfirmRemove(true)} />
        ) : null}
      </View>
      {confirmRemove ? (
        <Confirm
          text={m.confirmRemove}
          note={m.removeNote}
          yes={m.removePhoto}
          onYes={removePhoto}
          onNo={() => setConfirmRemove(false)}
        />
      ) : null}

      <Txt variant="subheading" style={{ marginTop: 14 }}>
        {m.settings}
      </Txt>
      {info.settings.map((s, i) => (
        <View
          key={s.name}
          style={{
            minHeight: 58,
            borderBottomWidth: 1,
            borderBottomColor: c.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.xs,
          }}>
          <Txt style={{ flex: 1 }} numberOfLines={2}>
            {settingLabel(s, t)}
          </Txt>
          {s.custom ? (
            <IconButton icon="trash" size={20} label={m.remove(s.name)} onPress={() => removeSetting(i)} />
          ) : null}
          <Txt
            variant="subheading"
            style={{
              minWidth: 28,
              marginRight: space.sm,
              textAlign: 'right',
              color: s.level === null ? c.textFaint : c.text,
            }}>
            {s.level ?? '–'}
          </Txt>
          <IconButton filled icon="remove" size={20} label={m.down(settingLabel(s, t))} onPress={() => step(i, -1)} />
          <IconButton filled icon="add" size={20} label={m.up(settingLabel(s, t))} onPress={() => step(i, 1)} />
        </View>
      ))}
      {adding === null ? (
        <Button kind="secondary" icon="add" title={m.addSetting} onPress={() => setAdding('')} />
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
          <Button kind="secondary" title={m.addButton} onPress={addSetting} />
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
