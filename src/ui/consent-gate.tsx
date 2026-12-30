// Tapa la app mientras falta un permiso para guardar datos: el general, al empezar, y el de salud, antes de lo primero que se anote.
import { usePathname } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { giveConsent, withdrawHealth } from '@/db/consent';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { Confirm } from '@/ui/confirm';
import { EraseAll, useSaveCopy } from '@/ui/erase-all-panel';
import { welcomePending } from '@/ui/first-time';
import { TextButton } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';
import { type Asking, checkConsent, useAsking } from '@/ui/privacy-gate';
import { type LegalId, LegalText } from '@/ui/legal-text';
import { Reason, RowsCard } from '@/ui/setting-rows';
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
    await giveConsent(db, id, new Date().toISOString());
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
  const { answer } = asking;
  useBack(() => {
    if (page !== 'aviso') setPage('aviso');
    else if (answer) answer(false);
    else BackHandler.exitApp();
  });
  if (page === 'no') return <Refused asking={asking} again={() => setPage('aviso')} />;
  if (page !== 'aviso')
    return (
      <Page
        key={page}
        title={page === 'politica' ? t.privacy.policy.title : t.terms.title}
        footer={<Back onPress={() => setPage('aviso')} />}>
        <LegalText id={page} />
      </Page>
    );
  return (
    <Page
      key="aviso"
      title={k.title}
      footer={
        <>
          <Txt variant="small" style={{ marginHorizontal: space.md, marginBottom: space.xs, color: c.textSoft }}>
            {k.adult}
          </Txt>
          <Button title={k.accept} onPress={accept} />
          <TextButton small title={k.refuse} onPress={() => setPage('no')} />
        </>
      }>
      <Txt style={{ marginBottom: space.lg, lineHeight: 23, color: c.textSoft }}>{k.text}</Txt>
      <RowsCard style={{ marginHorizontal: -space.sm }}>
        <Reason icon="note" {...k.points.what} />
        <Reason icon="goal" {...k.points.why} />
        <Reason icon="phone" {...k.points.where} />
        <Reason icon="lock" {...k.points.apart} />
        <Reason icon="check" {...k.points.yours} />
        <Reason icon="gym" {...k.points.training} />
      </RowsCard>
      <View style={{ marginTop: space.sm }}>
        <TextButton title={k.policy} onPress={() => setPage('politica')} />
        <TextButton title={k.terms} onPress={() => setPage('condiciones')} />
      </View>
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
      title={k.title}
      footer={
        <>
          <Button kind="light" title={k.again} onPress={again} />
          {answer ? <Back onPress={() => answer(false)} /> : null}
        </>
      }>
      <Txt style={{ lineHeight: 23, color: c.textSoft }}>{fresh ? k.fresh : k.used}</Txt>
      {fresh ? null : (
        <View style={{ marginTop: space.xl, gap: space.sm }}>
          <Button kind="secondary" icon="export" title={k.copy} disabled={copy.busy} onPress={copy.save} />
          {copy.message ? (
            <Txt
              variant="small"
              accessibilityLiveRegion="polite"
              style={{ marginHorizontal: space.md, color: copy.message.bad ? c.warning : c.text }}>
              {copy.message.text}
            </Txt>
          ) : null}
          <EraseAll />
        </View>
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
  const accept = useAccept(asking);
  const { answer } = asking;
  useBack(() => {
    if (answer) answer(false);
    else if (erasing) setErasing(false);
    else BackHandler.exitApp();
  });
  const erase = async () => {
    await withdrawHealth(db, new Date().toISOString());
    await checkConsent(db);
  };
  const body = { marginBottom: space.lg, lineHeight: 23, color: c.textSoft };
  return (
    <Page
      title={k.title}
      footer={
        erasing ? (
          <Confirm
            loose
            text={k.eraseAsk}
            loses={m.withdrawLoses}
            keeps={m.withdrawKeeps}
            note={m.fileNote}
            yes={t.common.delete}
            onYes={erase}
            onNo={() => setErasing(false)}
          />
        ) : (
          <>
            <Button title={answer ? k.accept : k.keep} onPress={accept} />
            {answer ? (
              <Button kind="secondary" title={k.refuse} onPress={() => answer(false)} />
            ) : (
              <Button kind="secondary" title={k.eraseNow} onPress={() => setErasing(true)} />
            )}
          </>
        )
      }>
      {answer ? null : <Txt style={[body, { fontWeight: '600', color: c.text }]}>{k.already}</Txt>}
      <Txt style={body}>{k.text}</Txt>
      <Txt style={body}>{k.why}</Txt>
      <Txt style={body}>{k.where}</Txt>
    </Page>
  );
}

function Back({ onPress }: { onPress: () => void }) {
  const t = useT();
  return <Button kind="secondary" title={t.common.back} onPress={onPress} />;
}

function Page({ title, footer, children }: { title: string; footer: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          contentWidth,
          { paddingHorizontal: space.xl, paddingTop: insets.top + space.xxl, paddingBottom: space.md },
        ]}>
        <WelcomeTitle size={34}>{title}</WelcomeTitle>
        <View style={{ marginTop: space.lg }}>{children}</View>
      </ScrollView>
      <WelcomeFooter>{footer}</WelcomeFooter>
    </>
  );
}
