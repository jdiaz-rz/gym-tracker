// Entrada desde el widget: abre Hoy aunque lo último que se vio fuera otro deporte.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { View } from 'react-native';

import { saveSport } from '@/db/outings';
import { useTheme } from '@/theme';
import { setSport } from '@/ui/current-sport';

export default function FromWidget() {
  const c = useTheme();
  const db = useSQLiteContext();
  useEffect(() => {
    setSport('gym');
    saveSport(db, 'gym');
    router.dismissTo('/');
  }, [db]);
  return <View style={{ flex: 1, backgroundColor: c.background }} />;
}
