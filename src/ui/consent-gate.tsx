// Tapa la app mientras falta un permiso para guardar datos: el general, al empezar, y el de salud, antes de lo primero que se anote.
import { usePathname } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCloudState } from '@/db/cloud-code';
import { type Stored, countStored, giveConsent, giveDataConsent, withdrawHealth } from '@/db/consent';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { SAVES_TO_DOWNLOADS } from '@/ui/backup-files';
import { Confirm } from '@/ui/confirm';
import { EraseAll, useSaveCopy } from '@/ui/erase-all-panel';
import { welcomePending } from '@/ui/first-time';
import { Icon, type IconName } from '@/ui/icon';
import { TextButton } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { type Asking, checkConsent, useAsking } from '@/ui/privacy-gate';
import { type LegalId, LegalText } from '@/ui/legal-text';
import { UnderClock } from '@/ui/screen-bar';
import { Reason, RowsCard, SettingRow } from '@/ui/setting-rows';
import { Shield } from '@/ui/shield';
import { useFail } from '@/ui/use-fail';
import { WelcomeFooter, WelcomeTitle } from '@/ui/welcome-page';

/** Lo que falta por responder, si ya toca mostrarlo: en una instalación nueva espera a «Empezar». */
function useShown(): Asking | null {
  const asking = useAsking();
  const path = usePathname();
  const waits = welcomePending() && !asking?.answer && (path === '/' || path.startsWith('/bienvenida'));
  return waits ? null : asking;
}

/** Lo de atrás no se lee en voz alta mientras se pregunta. */
export function BehindConsent({ children }: { children: ReactNode }) {
  const shown = useShown();
  return (
    <View style={{ flex: 1 }} importantForAccessibility={shown ? 'no-hide-descendants' : 'auto'}>
      {children}
    </View>
  );
}

export function ConsentGate() {
  const c = useTheme();
  const shown = useShown();
  if (!shown) return null;
  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]}>
      {shown.id === 'datos' ? <DataConsent asking={shown} /> : <HealthConsent asking={shown} />}
    </View>
  );
}

function useBack(onBack: () => void) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);
}

function useAccept({ id, answer }: Asking) {
  const db = useSQLiteContext();
  return async () => {
    const now = new Date().toISOString();
    if (id === 'datos') await giveDataConsent(db, now);
    else await giveConsent(db, id, now);
    if (answer) answer(true);
    else await checkConsent(db);
  };
}

function DataConsent({ asking }: { asking: Asking }) {
  const c = useTheme();
  const t = useT();
  const k = t.privacy.ask;
  const [page, setPage] = useState<'aviso' | LegalId | 'no'>('aviso');
  const accept = useAccept(asking);
  const db = useSQLiteContext();
  /** Ya sube su copia: lo que acepta también es eso. null: todavía no se sabe. */
  const [uploads, setUploads] = useState<boolean | null>(null);
  const fail = useFail();
  useEffect(() => {
    let alive = true;
    getCloudState(db)
      .then(({ user }) => alive && setUploads(user !== null))
      .catch(fail);
    return () => {
      alive = false;
    };
  }, [db, fail]);
  const { answer } = asking;
  useBack(() => {
    if (page !== 'aviso') setPage('aviso');
    else if (answer) answer(false);
    else BackHandler.exitApp();
  });
  if (page === 'no') return <Refused asking={asking} again={() => setPage('aviso')} />;
  if (page !== 'aviso')
    return (
      <Page key={page} title={t.privacy.legal.title} footer={<Back onPress={() => setPage('aviso')} />}>
        <LegalText first={page} />
      </Page>
    );
  const link = (id: LegalId, text: string) => (
    <Txt
      variant="small"
      accessibilityRole="link"
      onPress={() => setPage(id)}
      style={{ fontWeight: '600', textDecorationLine: 'underline' }}>
      {text}
    </Txt>
  );
  return (
    <Page
      key="aviso"
      icon="lock"
      beside
      title={k.title}
      footer={
        <>
          <Txt variant="small" style={{ marginHorizontal: space.md, marginBottom: space.xs, color: c.textSoft }}>
            {k.adult.start}
            {link('condiciones', k.adult.terms)}
            {k.adult.middle}
            {link('politica', k.adult.policy)}
            {k.adult.end}
          </Txt>
          <Button title={k.accept} disabled={uploads === null} onPress={accept} />
          <TextButton small title={k.refuse} onPress={() => setPage('no')} />
        </>
      }>
      <Txt style={{ marginBottom: space.md, lineHeight: 22, color: c.textSoft }}>{k.text}</Txt>
      <RowsCard style={{ paddingVertical: 0 }}>
        <Reason tight icon="note" {...k.points.what} />
        <Reason tight icon="phone" {...k.points.where} />
        {uploads ? <Reason tight icon="cloud" {...k.points.cloud} /> : null}
        <Reason tight icon="lock" {...k.points.apart} />
        <Reason tight icon="gym" {...k.points.training} />
      </RowsCard>
      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {k.yours}
      </Txt>
    </Page>
  );
}

function Refused({ asking, again }: { asking: Asking; again: () => void }) {
  const c = useTheme();
  const t = useT();
  const k = t.privacy.refused;
  const copy = useSaveCopy();
  const fresh = welcomePending();
  const { answer } = asking;
  return (
    <Page
      icon="lock"
      gray
      title={k.title}
      footer={
        <>
          <Button title={k.again} onPress={again} />
          {answer ? <Back onPress={() => answer(false)} /> : null}
        </>
      }>
      <Txt style={{ lineHeight: 23, color: c.textSoft }}>{fresh ? k.fresh : k.used}</Txt>
      {fresh ? null : (
        <>
          <RowsCard style={{ marginTop: space.xl, paddingVertical: 0 }}>
            <SettingRow
              icon="export"
              title={k.copy}
              detail={SAVES_TO_DOWNLOADS ? k.copyDownloads : k.copyShare}
              onPress={copy.busy ? undefined : copy.save}
            />
            <EraseAll row />
          </RowsCard>
          {copy.message ? (
            <Txt
              variant="small"
              accessibilityLiveRegion="polite"
              style={{ marginTop: space.md, color: copy.message.bad ? c.warning : c.text }}>
              {copy.message.text}
            </Txt>
          ) : null}
        </>
      )}
    </Page>
  );
}

function HealthConsent({ asking }: { asking: Asking }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.privacy.health;
  const m = t.privacy.mine;
  const [erasing, setErasing] = useState(false);
  const [stored, setStored] = useState<Stored | null>(null);
  const accept = useAccept(asking);
  const { answer } = asking;
  useEffect(() => {
    let alive = true;
    if (!answer) countStored(db).then((n) => alive && setStored(n));
    return () => {
      alive = false;
    };
  }, [db, answer]);
  useBack(() => {
    if (answer) answer(false);
    else BackHandler.exitApp();
  });
  const erase = async () => {
    await withdrawHealth(db, new Date().toISOString());
    await checkConsent(db);
  };
  // Hasta contar lo que hay no se dice nada: es un instante.
  const intro = answer ? k.text : stored ? k.already(stored.weights, stored.discomforts, stored.indications) : ' ';
  return (
    <Page
      icon="pulse"
      title={k.title}
      footer={
        <>
          <Button title={answer && !asking.asIs ? k.accept : k.keep} onPress={accept} />
          {answer ? (
            <Button kind="secondary" title={k.refuse} onPress={() => answer(false)} />
          ) : (
            <Button kind="secondary" title={k.eraseNow} onPress={() => setErasing(true)} />
          )}
        </>
      }>
      <Txt style={{ marginBottom: space.xl, lineHeight: 23, color: c.textSoft }}>{intro}</Txt>
      <RowsCard style={{ paddingVertical: 0 }}>
        <Reason icon="bodyWeight" {...k.points.what} />
        <Reason icon="done" {...k.points.why} />
        <Reason icon="phone" {...k.points.where} />
      </RowsCard>
      {answer ? null : (
        <Txt variant="small" muted style={{ marginTop: 14 }}>
          {k.optional}
        </Txt>
      )}
      {erasing ? (
        <Confirm
          sheet
          text={k.eraseAsk}
          loses={m.withdrawLoses}
          keeps={m.withdrawKeeps}
          note={m.fileNote}
          yes={t.common.delete}
          onYes={erase}
          onNo={() => setErasing(false)}
        />
      ) : null}
    </Page>
  );
}

function Back({ onPress }: { onPress: () => void }) {
  const t = useT();
  return <Button kind="secondary" title={t.common.back} onPress={onPress} />;
}

function Page({
  icon,
  gray,
  beside,
  title,
  footer,
  children,
}: {
  /** Dentro del escudo. */
  icon?: IconName;
  gray?: boolean;
  /** El escudo al lado del título, para que quepa más. */
  beside?: boolean;
  title: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const c = useTheme();
  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          contentWidth,
          { paddingHorizontal: space.xl, paddingTop: insets.top + (beside ? 20 : space.xxl), paddingBottom: space.md },
        ]}>
        <View style={beside ? { flexDirection: 'row', alignItems: 'center', gap: 18 } : { gap: 22 }}>
          {icon ? (
            <Shield height={74} gray={gray}>
              <Icon name={icon} size={37} color={gray ? '#9A9DA2' : '#FFFFFF'} mono />
            </Shield>
          ) : null}
          <View style={beside ? { flex: 1 } : null}>
            <WelcomeTitle size={34}>{title}</WelcomeTitle>
          </View>
        </View>
        <View style={{ marginTop: icon ? 14 : space.lg }}>{children}</View>
      </ScrollView>
      <UnderClock color={c.background} />
      <WelcomeFooter>{footer}</WelcomeFooter>
    </>
  );
}
