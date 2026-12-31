// En Ajustes, dentro de «Copia de seguridad»: prender la copia automática y, en iPhone, elegir su carpeta.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { type AutoBackup, getAutoBackup, setAutoBackup } from '@/db/auto-backup';
import { getAutoFolder } from '@/db/auto-folder';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { runAutoBackup, useAutoBackupVersion } from '@/ui/auto-backup';
import { PICKS_FOLDER, chooseAutoFolder, folderPath } from '@/ui/auto-place';
import { TextButton } from '@/ui/pieces';
import { Txt } from '@/ui/primitives';
import { SettingRow } from '@/ui/setting-rows';

import type { PickedFolder } from '../../modules/copy-folder';

export function AutoBackupRow({
  auto,
  locked,
  run,
  onChange,
  onMessage,
}: {
  auto: AutoBackup;
  /** Las copias van con contraseña. */
  locked: boolean;
  /** Corre algo y dice si falló. */
  run: (task: () => Promise<void>) => void;
  onChange: () => void;
  onMessage: (text: string) => void;
}) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.autoBackup;
  const version = useAutoBackupVersion();
  const [folder, setFolder] = useState<PickedFolder | null>(null);
  const on = auto.on === true;

  useFocusEffect(
    useCallback(() => {
      if (!PICKS_FOLDER || version < 0) return;
      let alive = true;
      getAutoFolder(db).then((f) => alive && setFolder(f));
      return () => {
        alive = false;
      };
    }, [db, version]),
  );

  const save = async (turnOn: boolean) => {
    await setAutoBackup(db, turnOn, new Date().toISOString());
    onChange();
    if (turnOn) await runAutoBackup(db);
    return !(await getAutoBackup(db)).failed;
  };

  const toggle = () =>
    run(async () => {
      const first = !on && PICKS_FOLDER && !folder;
      if (first && !(await chooseAutoFolder(db))) return;
      const saved = await save(!on);
      onMessage(saved && first && !locked ? k.lockTip : '');
    });

  const change = () =>
    run(async () => {
      if (!(await chooseAutoFolder(db))) return;
      const saved = await save(true);
      const moved = (await getAutoFolder(db))?.path !== folder?.path;
      onMessage(saved && moved ? (locked ? k.moved : `${k.moved} ${k.lockTip}`) : '');
    });

  return (
    <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.border, paddingBottom: space.md }}>
      <SettingRow title={k.title} detail={on ? k.on : k.off} on={on} onPress={toggle} />
      {on && folder ? (
        <View style={{ alignItems: 'flex-start' }}>
          <Txt variant="small">{k.folder(folderPath(folder, t))}</Txt>
          <TextButton small title={k.changeFolder} onPress={change} />
        </View>
      ) : null}
      {PICKS_FOLDER && !(on && folder && !auto.failed) ? (
        <Txt variant="small" style={{ marginBottom: space.sm }}>
          {k.howTo}
        </Txt>
      ) : null}
      <Txt variant="small" style={{ color: on && auto.failed ? c.warning : c.textMuted }}>
        {on && auto.failed ? `${k.failed}. ${k.failedWhy}` : k.privacy}
      </Txt>
    </View>
  );
}
