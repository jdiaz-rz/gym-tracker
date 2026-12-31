// «Qué hay de nuevo»: la ventana que sale una vez al abrir una versión nueva, y la lista completa que queda en Ajustes.
import { usePathname } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { markNewsSeen, newsSeen } from '@/db/news';
import { newsSince } from '@/domain/news';
import { useT } from '@/i18n';
import { IPHONE } from '@/i18n/device';
import { space } from '@/theme';
import { BottomSheet } from '@/ui/bottom-sheet';
import { useOpened, welcomePending } from '@/ui/first-time';
import { useAsking } from '@/ui/privacy-gate';
import { Button, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';
import { APP_VERSION } from '@/ui/this-phone';

/** Las versiones que ya tienen su lista y trae esta app. */
export function useNews(seen: string | null = null): string[] {
  return newsSince(Object.keys(useT().news.changes), APP_VERSION, seen);
}

/** Al terminar la bienvenida: a quien acaba de llegar todo le es nuevo. */
export const newsRead = (db: SQLiteDatabase) => markNewsSeen(db, APP_VERSION);

/** Donde abre la app. Sobre otra pantalla estorbaría lo que se vino a hacer. */
const HOMES = ['/', '/registrar'];

export function NewsSheet() {
  const t = useT();
  const db = useSQLiteContext();
  /** `undefined`: no se ha mirado, o no hay nada que contar. */
  const [seen, setSeen] = useState<string | null>();
  const versions = useNews(seen);
  const home = HOMES.includes(usePathname());
  const opened = useOpened();
  const asking = useAsking();
  const { timer } = useRestTimer();
  useEffect(() => {
    if (welcomePending()) return;
    newsSeen(db)
      .then((last) => {
        // En iPhone no hubo versiones sin esta lista: si no hay nada guardado, la app es recién puesta.
        if (last === null && IPHONE) return newsRead(db);
        setSeen(last);
      })
      // Es un aviso: si no se puede leer, la app sigue igual.
      .catch(() => {});
  }, [db]);
  if (seen === undefined || !versions.length || !home || !opened || asking || timer) return null;
  const close = () => {
    setSeen(undefined);
    newsRead(db);
  };
  return (
    <BottomSheet title={t.news.title} onClose={close}>
      <NewsList versions={versions} />
      <View style={{ marginTop: space.xl }}>
        <Button title={t.news.close} onPress={close} />
      </View>
    </BottomSheet>
  );
}

export function NewsList({ versions }: { versions: string[] }) {
  const k = useT().news;
  const changes: Record<string, { title: string; text: string }[]> = k.changes;
  return (
    <View style={{ gap: space.xl }}>
      {versions.map((version) => (
        <View key={version} style={{ gap: space.md }}>
          <Txt variant="label" muted accessibilityRole="header">
            {k.version(version)}
          </Txt>
          {changes[version].map((change) => (
            <View key={change.title} style={{ gap: 2 }}>
              <Txt variant="subheading">{change.title}</Txt>
              <Txt muted>{change.text}</Txt>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
