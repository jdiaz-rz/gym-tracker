// Entrada desde los widgets: abre Hoy, o el deporte que diga, aunque lo último que se vio fuera otro.
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { View } from 'react-native';

import { saveSport } from '@/db/outings';
import { parseSport } from '@/domain/sports';
import { useTheme } from '@/theme';
import { setSport } from '@/ui/current-sport';

export default function FromWidget() {
  const c = useTheme();
  const db = useSQLiteContext();
  const { deporte } = useLocalSearchParams<{ deporte?: string }>();
  useEffect(() => {
    const sport = parseSport(deporte ?? null);
    setSport(sport);
    saveSport(db, sport);
    router.dismissTo(sport === 'gym' ? '/' : '/registrar');
  }, [db, deporte]);
  return <View style={{ flex: 1, backgroundColor: c.background }} />;
}
