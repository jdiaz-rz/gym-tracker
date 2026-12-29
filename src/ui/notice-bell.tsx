// La campana de la barra de arriba: abre los avisos de toda la app y dice cuántos no se han visto.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { useAutoBackupVersion } from '@/ui/auto-backup';
import { countNotices, useNoticeCount } from '@/ui/notice-count';
import { IconButton, Txt } from '@/ui/primitives';
import { useToday } from '@/ui/use-today';
import { useWatchVersion } from '@/ui/watch-sync';
import { rereadOn } from '@/ui/reread';

const SIZE = 18;

export function NoticeBell() {
  const c = useTheme();
  const t = useT();
  const db = useSQLiteContext();
  const count = useNoticeCount();
  // Se cuentan al volver a la pantalla, al cambiar el día y cuando llega algo del reloj o se guarda la copia sola.
  const version = `${useToday()} ${useWatchVersion()} ${useAutoBackupVersion()}`;
  useFocusEffect(
    useCallback(() => {
      rereadOn(version);
      countNotices(db);
    }, [db, version]),
  );
  return (
    <View>
      <IconButton icon="bell" label={t.notices.open(count)} onPress={() => router.push('/avisos')} />
      {count ? (
        <View
          style={{
            position: 'absolute',
            top: 3,
            right: 2,
            minWidth: SIZE,
            height: SIZE,
            paddingHorizontal: 4,
            borderRadius: SIZE / 2,
            backgroundColor: c.accent,
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}>
          <Txt
            aria-hidden
            maxFontSizeMultiplier={1.1}
            style={{ fontSize: 12, lineHeight: 16, fontWeight: '700', color: c.onAccent }}>
            {count > 9 ? '9+' : count}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}
