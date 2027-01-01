// «Qué hay de nuevo»: la ventana que sale una vez al abrir una versión nueva, y la lista completa que queda en Ajustes.
import { type Href, router, usePathname } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { markNewsSeen, newsSeen } from '@/db/news';
import { newsSince } from '@/domain/news';
import { useT } from '@/i18n';
import { IPHONE } from '@/i18n/device';
import { space, useTheme } from '@/theme';
import { BottomSheet } from '@/ui/bottom-sheet';
import { CAN_ENTER } from '@/ui/cloud-enter';
import { useOpened, welcomePending } from '@/ui/first-time';
import { Icon, type IconName } from '@/ui/icon';
import { Logo } from '@/ui/logo';
import { useAsking } from '@/ui/privacy-gate';
import { Button, Card, Txt } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';
import { APP_VERSION } from '@/ui/this-phone';

/** El icono de cada novedad, en el orden de sus textos, y a dónde lleva. Con `off` no sale en esta app. */
export const NEWS_LOOK: Record<string, { icon: IconName; to?: Href; off?: boolean }[]> = {
  '1.0.0': [{ icon: 'gym' }],
  '1.0.1': [
    { icon: 'cloud', to: '/cuenta', off: !CAN_ENTER },
    { icon: 'export', to: '/copia' },
    { icon: 'message', to: '/problema' },
    { icon: 'urgent' },
  ],
};

/** La primera que se repartió, cuando la lista no existía. */
const FIRST = '1.0.0';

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
        setSeen(last ?? FIRST);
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
    <BottomSheet
      title={t.news.title}
      mark={<Logo size={34} />}
      note={versions.length === 1 ? t.news.version(versions[0]) : undefined}
      onClose={close}>
      {versions.map((version) => (
        <View key={version}>
          {versions.length > 1 ? <VersionTitle version={version} /> : null}
          <Changes version={version} onLeave={close} />
        </View>
      ))}
      <View style={{ marginTop: space.lg }}>
        <Button title={t.news.close} onPress={close} />
      </View>
    </BottomSheet>
  );
}

export function NewsList({ versions }: { versions: string[] }) {
  return versions.map((version) => (
    <View key={version}>
      <VersionTitle version={version} />
      <Card style={{ paddingHorizontal: space.lg }}>
        <Changes version={version} />
      </Card>
    </View>
  ));
}

function VersionTitle({ version }: { version: string }) {
  const c = useTheme();
  return (
    <Txt
      accessibilityRole="header"
      variant="subheading"
      style={{ marginTop: space.xl, marginBottom: 10, color: c.textSoft }}>
      {useT().news.version(version)}
    </Txt>
  );
}

/** `onLeave`: se va a otra pantalla desde una de ellas. */
function Changes({ version, onLeave }: { version: string; onLeave?: () => void }) {
  const c = useTheme();
  const changes: Record<string, { title: string; text: string }[]> = useT().news.changes;
  const shown = changes[version].map((change, i) => ({ ...change, ...NEWS_LOOK[version][i] })).filter((n) => !n.off);
  return shown.map(({ title, text, icon, to }, i) => {
    const body = (
      <>
        <Icon name={icon} size={30} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt variant="subheading">{title}</Txt>
          <Txt style={{ color: c.textSoft }}>{text}</Txt>
        </View>
      </>
    );
    const look = {
      paddingVertical: 14,
      borderTopWidth: i ? 1 : 0,
      borderTopColor: c.border,
      flexDirection: 'row',
      gap: 14,
    } as const;
    if (!to)
      return (
        <View key={title} style={look}>
          {body}
        </View>
      );
    return (
      <Pressable
        key={title}
        accessibilityRole="button"
        onPress={() => {
          onLeave?.();
          router.push(to);
        }}
        style={({ pressed }) => [look, { opacity: pressed ? 0.6 : 1 }]}>
        {body}
        <View style={{ justifyContent: 'center' }}>
          <Icon name="forward" size={20} />
        </View>
      </Pressable>
    );
  });
}
