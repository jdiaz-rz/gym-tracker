// Ajustes como una lista de apartados: cada fila muestra cómo está y al tocarla se abre su pantalla.
import { type Href, router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { getBackupStatus } from '@/db/backup';
import { type DeloadSettings, getDeloadSettings } from '@/db/deload';
import { type Body, loadBody } from '@/db/discomfort';
import { getProfile } from '@/db/profile';
import { getSetting } from '@/db/settings';
import { localDate } from '@/domain/logging';
import { type PlateSetup, parseSetup, plateText } from '@/domain/plates';
import type { Profile } from '@/domain/profile';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { LANG_NAMES, type LangChoice, parseLangChoice, resolveLang, useT } from '@/i18n';
import { daysAgo } from '@/ui/backup-section';
import { deloadDetail } from '@/ui/deload-ui';
import { discomfortDetail } from '@/ui/discomfort-ui';
import { PLATES_KEY } from '@/ui/plates';
import { Card, Txt, ScreenTitle } from '@/ui/primitives';
import { OPEN_3D_KEY, SHEET_3D_KEY } from '@/db/machine-3d';
import { profileDetail } from '@/ui/profile-section';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useRestTimer } from '@/ui/rest-timer';

type Status = {
  prefill: boolean;
  ask: boolean;
  calendarSimple: boolean;
  lastBackup: string | null;
  language: LangChoice;
  deload: DeloadSettings;
  profile: Profile;
  body: Body;
  open3d: boolean;
  sheet3d: boolean;
  plates: PlateSetup;
};

export default function SettingsScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const rest = useRestTimer();
  const t = useT();
  const today = localDate(new Date());
  const [s, setS] = useState<Status | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([
        getSetting(db, 'suggest_prefill'),
        getSetting(db, 'today_changes_ask'),
        getSetting(db, 'calendar_simple'),
        getBackupStatus(db, today),
        getSetting(db, 'language'),
        getDeloadSettings(db),
        getProfile(db),
        loadBody(db, today),
        getSetting(db, OPEN_3D_KEY),
        getSetting(db, SHEET_3D_KEY),
        getSetting(db, PLATES_KEY),
      ]).then(([prefill, ask, simple, backup, language, deload, profile, body, open3d, sheet3d, plates]) => {
        if (!alive) return;
        setS({
          prefill: prefill !== '0',
          ask: ask !== '0',
          calendarSimple: simple === '1',
          lastBackup: backup.lastBackup,
          language: parseLangChoice(language),
          deload,
          profile,
          body,
          open3d: open3d !== '0',
          sheet3d: sheet3d !== '0',
          plates: parseSetup(plates),
        });
      });
      return () => {
        alive = false;
      };
    }, [db, today]),
  );

  const d = t.settings.detail;
  const lang = s?.language ?? 'auto';
  const setup = s?.plates ?? parseSetup(null);
  const bar = setup.bars.kg.barra;
  const rows: { title: string; detail: string; warn?: boolean; href: Href }[] = [
    {
      title: t.settings.sections.perfil,
      detail: profileDetail(s?.profile ?? null, t),
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'perfil' } },
    },
    {
      title: t.settings.sections.molestias,
      detail: discomfortDetail(s?.body ?? null, t),
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'molestias' } },
    },
    {
      title: t.settings.sections.idioma,
      detail: lang === 'auto' ? t.settings.language.auto(LANG_NAMES[resolveLang('auto')]) : LANG_NAMES[lang],
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'idioma' } },
    },
    {
      title: t.settings.sections.descanso,
      detail: rest.autostart ? d.restAuto : d.restManual,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'descanso' } },
    },
    {
      title: t.settings.sections.sugerencia,
      detail: s?.prefill === false ? d.suggestTip : d.suggestPrefill,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'sugerencia' } },
    },
    {
      title: t.settings.sections['cambios-hoy'],
      detail: s?.ask === false ? d.todayOnly : d.todayAsk,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'cambios-hoy' } },
    },
    {
      title: t.settings.sections.calendario,
      detail: s?.calendarSimple ? d.calendarSimple : d.calendarAll,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'calendario' } },
    },
    {
      title: t.settings.sections.descarga,
      detail: deloadDetail(s?.deload ?? null, t),
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'descarga' } },
    },
    {
      title: t.settings.sections['maquinas-3d'],
      detail:
        s?.open3d === false
          ? s.sheet3d
            ? d.machines3dSheet
            : d.machines3dTap
          : s?.sheet3d === false
            ? d.machines3dOpen
            : d.machines3dBoth,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'maquinas-3d' } },
    },
    {
      title: t.settings.sections.discos,
      detail: t.plates.settings.detail(bar === null ? null : `${plateText(bar, t)} kg`, setup.plates.kg.length),
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'discos' } },
    },
    {
      title: t.settings.sections.avisos,
      detail: d.alerts,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'avisos' } },
    },
    {
      title: t.settings.sections.copia,
      detail: s?.lastBackup ? d.lastBackup(t.common.ago(daysAgo(s.lastBackup, today))) : d.noBackup,
      warn: s !== null && !s.lastBackup,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'copia' } },
    },
    {
      title: t.settings.sections['prueba-gps'],
      detail: t.gps.detail,
      href: { pathname: '/ajuste/[seccion]', params: { seccion: 'prueba-gps' } },
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle style={{ marginBottom: space.xl }}>{t.titles.settings}</ScreenTitle>
      <Card style={{ paddingHorizontal: space.lg }}>
        {rows.map((r, i) => (
          <Pressable
            key={r.title}
            accessibilityRole="button"
            onPress={() => router.push(r.href)}
            style={({ pressed }) => ({
              minHeight: touch + space.lg,
              paddingVertical: space.md,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: c.border,
              opacity: pressed ? 0.6 : 1,
            })}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt style={{ fontWeight: '600' }}>{r.title}</Txt>
              <Txt variant="small" style={{ color: r.warn ? c.warning : c.textMuted }} numberOfLines={1}>
                {r.detail}
              </Txt>
            </View>
            <Txt style={{ color: c.textFaint, fontSize: 22 }}>›</Txt>
          </Pressable>
        ))}
      </Card>
    </ScrollView>
  );
}
