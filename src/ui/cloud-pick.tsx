// El celular y la nube tienen datos: se elige con cuáles se sigue, viendo cuánto trae cada uno y qué se pierde.
import { type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import type { BackupSummary } from '@/domain/backup';
import { shortDate } from '@/domain/logging';
import { useT } from '@/i18n';
import { ZoneContext, radius, space, useTheme } from '@/theme';
import { Alert, Counts, countsOf } from '@/ui/cloud-pieces';
import { Icon, type IconName } from '@/ui/icon';
import { type Back, Page } from '@/ui/page';
import { TextButton } from '@/ui/pieces';
import { Button, Txt } from '@/ui/primitives';

export function PickCopy({
  back,
  from,
  copy,
  now,
  since,
  busy,
  onBring,
  onKeep,
  onCancel,
  children,
}: {
  back: Back;
  /** De cuándo es la de la nube. */
  from: string;
  copy: BackupSummary;
  now: BackupSummary;
  /** Lo primero que se anotó en este celular. */
  since: string | null;
  busy: boolean;
  onBring: () => void;
  onKeep: () => void;
  onCancel: () => void;
  children: ReactNode;
}) {
  const t = useT();
  const k = t.account.found;
  const [cloud, setCloud] = useState(true);
  return (
    <Page
      back={back}
      title={k.choose}
      text={k.chooseText}
      foot={
        <>
          {cloud ? (
            <Button icon="import" title={k.bring} disabled={busy} onPress={onBring} />
          ) : (
            <Button title={k.keep} disabled={busy} onPress={onKeep} />
          )}
          <TextButton title={k.cancel} onPress={onCancel} />
        </>
      }>
      <View accessibilityRole="radiogroup" style={{ marginTop: 18, marginHorizontal: -space.md, gap: space.sm }}>
        <Side
          icon="cloud"
          title={k.cloud}
          when={from}
          of={countsOf(copy, t)}
          on={cloud}
          onPick={() => setCloud(true)}
        />
        <Side
          icon="phone"
          title={k.phone}
          when={since ? k.since(shortDate(since, t)) : ''}
          of={countsOf(now, t)}
          on={!cloud}
          onPick={() => setCloud(false)}
        />
      </View>
      <View style={{ marginTop: 18 }}>
        <Alert>{cloud ? k.replaces(k.replacesWhat(now.sessions, now.outings)) : k.keepLoses}</Alert>
      </View>
      <Txt variant="small" muted style={{ marginTop: 14 }}>
        {k.only}
      </Txt>
      {children}
    </Page>
  );
}

function Side({
  icon,
  title,
  when,
  of,
  on,
  onPick,
}: {
  icon: IconName;
  title: string;
  when: string;
  of: [number, string][];
  on: boolean;
  onPick: () => void;
}) {
  const c = useTheme();
  return (
    <ZoneContext value="card">
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: on }}
        onPress={onPick}
        style={({ pressed }) => ({
          paddingVertical: 18,
          paddingHorizontal: space.lg,
          borderRadius: radius.lg,
          borderWidth: 2,
          borderColor: on ? c.text : c.surface,
          backgroundColor: c.surface,
          flexDirection: 'row',
          gap: 14,
          opacity: pressed ? 0.75 : 1,
        })}>
        <Icon name={icon} size={30} />
        <View style={{ flex: 1 }}>
          <Txt variant="subheading">{title}</Txt>
          {when ? (
            <Txt variant="small" muted style={{ marginTop: 3 }}>
              {when}
            </Txt>
          ) : null}
          <View
            style={{ marginTop: space.md, flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: space.xs }}>
            <Counts of={of} size={24} />
          </View>
        </View>
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            borderWidth: 2,
            borderColor: on ? c.text : c.tone('#4A4A4A'),
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {on ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.text }} /> : null}
        </View>
      </Pressable>
    </ZoneContext>
  );
}
