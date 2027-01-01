// Las piezas de la cuenta: el botón de Google, lo que se dice al entrar y qué se sube.
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { CloudError, type CloudFail } from '@/domain/cloud-server';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { type FoundCopy, enterWithGoogle, settleCloud } from '@/ui/cloud-enter';
import { Card, Txt } from '@/ui/primitives';
import { Reason } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';

import type { GoogleProblem } from '../../modules/google-sign-in';

export type AccountProblem = CloudFail | Exclude<GoogleProblem, 'otro'> | 'otro';
export const problemOf = (e: unknown): AccountProblem => (e instanceof CloudError ? e.why : 'otro');

/** La G, con los colores que pide Google. */
const G = [
  [
    '#4285F4',
    'M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z',
  ],
  [
    '#34A853',
    'M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z',
  ],
  [
    '#FBBC05',
    'M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z',
  ],
  [
    '#EA4335',
    'M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z',
  ],
] as const;

export type Doing = 'entrando' | 'buscando' | null;

/** El de Google, que no se puede pintar del color de la app: claro en el tema oscuro y oscuro en el claro. */
export function GoogleButton({ doing, onPress }: { doing: Doing; onPress: () => void }) {
  const c = useTheme();
  const k = useT().account;
  const ink = c.light ? '#E3E3E3' : '#1F1F1F';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: doing !== null }}
      disabled={doing !== null}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        paddingHorizontal: space.lg,
        borderRadius: radius.md,
        backgroundColor: c.light ? '#131314' : '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.md,
        opacity: pressed || doing ? 0.75 : 1,
      })}>
      {doing ? null : (
        <Svg width={20} height={20} viewBox="0 0 48 48">
          {G.map(([fill, d]) => (
            <Path key={fill} fill={fill} d={d} />
          ))}
        </Svg>
      )}
      <Txt style={{ fontSize: 17, fontWeight: '600', color: ink }}>
        {doing === 'entrando' ? k.entering : doing === 'buscando' ? k.looking : k.enter}
      </Txt>
    </Pressable>
  );
}

export function ProblemText({ problem }: { problem: AccountProblem | null }) {
  const c = useTheme();
  const k = useT().account;
  if (!problem) return null;
  return (
    <Txt variant="small" accessibilityLiveRegion="polite" style={{ color: c.warning }}>
      {k.problems[problem]}
    </Txt>
  );
}

/** Entrar, y buscar si la cuenta ya tenía una copia. `onSettled`: no había nada que decidir y ya está subiendo. */
export function useEnter(onSettled: () => void) {
  const db = useSQLiteContext();
  const [busy, setBusy] = useBusy();
  const [doing, setDoing] = useState<Doing>(null);
  const [problem, setProblem] = useState<AccountProblem | null>(null);
  const [found, setFound] = useState<FoundCopy | null>(null);

  const run = async (enters: boolean) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (enters) {
        setDoing('entrando');
        const answer = await enterWithGoogle();
        if (answer === 'no') return;
        if (answer !== 'si') return setProblem(answer);
      }
      setDoing('buscando');
      const copy = await settleCloud(db);
      setFound(copy);
      if (!copy) onSettled();
    } catch (e) {
      setProblem(problemOf(e));
    } finally {
      setDoing(null);
      setBusy(false);
    }
  };
  return {
    doing: busy ? doing : null,
    problem,
    found,
    enter: () => run(true),
    /** Ya entró: solo buscar la copia. */
    settle: () => run(false),
    close: () => setFound(null),
  };
}

/** Qué se sube, qué va cerrado y qué no sale del celular. */
export function WhatGoes() {
  const c = useTheme();
  const k = useT().account;
  const all = [
    ['cloud', k.reasons.alone],
    ['lock', k.reasons.closed],
    ['gym', k.reasons.open],
    ['photo', k.reasons.never],
  ] as const;
  return (
    <>
      <Card style={{ paddingHorizontal: space.lg }}>
        {all.map(([icon, { title, text }], i) => (
          <View key={icon} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
            <Reason icon={icon} title={title} text={text} />
          </View>
        ))}
      </Card>
      <Txt variant="small" muted style={{ marginTop: space.md }}>
        {k.where}
      </Txt>
    </>
  );
}
