// Crear una rutina con ayuda de una IA: copiar las instrucciones, pegar la respuesta, revisar y crear.
// La app no se conecta a ninguna IA: la persona copia y pega el texto (ver docs/ideas.md y CLAUDE.md).
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, View } from 'react-native';

import { useT } from '@/i18n';
import { listExercises } from '@/db/catalog';
import { getProfile } from '@/db/profile';
import { type Chosen, createFromText, matchExercises } from '@/db/routine-text';
import type { Profile } from '@/domain/profile';
import { type TextRoutine, parseRoutineText } from '@/domain/routine-text';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { Input } from '@/ui/input';
import { AiReview } from '@/ui/ai-review';
import { bodyForAi } from '@/ui/discomfort-ui';
import { ExercisePicker } from '@/ui/exercise-picker';
import { Icon } from '@/ui/icon';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { NumberBox, Warning } from '@/ui/pieces';
import { Button, Card, CheckMark, ScreenTitle, Txt, withTypeface } from '@/ui/primitives';
import { useBody } from '@/ui/use-body';
import { useBusy } from '@/ui/use-busy';
import { useFail } from '@/ui/use-fail';

async function copyText(text: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      await navigator.clipboard.writeText(text);
      return true;
    }
    // En el celular, el menú de compartir tiene "Copiar" y permite mandarlo directo a la app de la IA.
    await Share.share({ message: text });
    return true;
  } catch {
    return false;
  }
}

export default function AiRoutineScreen() {
  const c = useTheme();
  const t = useT();
  const k = t.routines.ai;
  const db = useSQLiteContext();
  const [names, setNames] = useState<string[]>([]);
  const [timedNames, setTimedNames] = useState<string[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const { body } = useBody();
  // Datos de salud: solo van en el texto si la persona marca la casilla.
  const [withBody, setWithBody] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<TextRoutine | null>(null);
  const [chosen, setChosen] = useState<Chosen>({});
  const [removed, setRemoved] = useState<number[]>([]);
  const [busy, setBusy] = useBusy();
  // El ejercicio del texto que se busca en la lista.
  const [picking, setPicking] = useState<{ line: number; name: string } | null>(null);
  const guard = useLeaveGuard(
    text.trim() !== '',
    picking ? () => setPicking(null) : parsed ? () => setParsed(null) : null,
  );

  const fail = useFail();
  useEffect(() => {
    let alive = true;
    listExercises(db)
      .then((list) => {
        if (!alive) return;
        const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
        setNames(sorted.map((e) => e.name));
        setTimedNames(sorted.filter((e) => e.timed).map((e) => e.name));
      })
      .catch(fail);
    getProfile(db).then((p) => alive && setProfile(p));
    return () => {
      alive = false;
    };
  }, [db, fail]);

  // Al volver de crear un ejercicio, se reconoce solo (los elegidos a mano se conservan).
  useFocusEffect(
    useCallback(() => {
      if (!parsed) return;
      let alive = true;
      matchExercises(db, parsed)
        .then((found) => alive && setChosen((prev) => ({ ...found, ...prev })))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, parsed, fail]),
  );

  const prompt = k.prompt(
    names,
    profile?.goal ? t.profile.goals[profile.goal] : null,
    profile?.level ? t.profile.levels[profile.level] : null,
    withBody && body ? bodyForAi(body, t) || null : null,
    timedNames,
  );
  const review = async () => {
    const p = parseRoutineText(text);
    if (!p.days.some((d) => d.exercises.length)) {
      setProblem(k.nothing);
      return;
    }
    setProblem(null);
    setRemoved([]);
    setChosen(await matchExercises(db, p));
    setParsed(p);
  };
  const create = async () => {
    if (!parsed) return;
    setBusy(true);
    const kept = Object.fromEntries(Object.entries(chosen).filter(([line]) => !removed.includes(Number(line))));
    const id = await createFromText(db, parsed, kept, t.routines.list.defaultName);
    setBusy(false);
    guard.leave(() => router.replace({ pathname: '/editar-rutina/[id]', params: { id } }));
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, gap: space.md, paddingBottom: space.xxl },
      ]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <LeaveDialog visible={guard.asking} onDiscard={() => guard.leave(() => router.back())} onStay={guard.stay} />
      {picking ? (
        <ExercisePicker
          title={k.pickTitle(picking.name)}
          onPick={(ex) => {
            setChosen((prev) => ({ ...prev, [picking.line]: ex }));
            setPicking(null);
          }}
        />
      ) : parsed ? (
        <AiReview
          parsed={parsed}
          chosen={chosen}
          removed={removed}
          busy={busy}
          onPick={setPicking}
          onRemove={(line) =>
            setRemoved((prev) => (prev.includes(line) ? prev.filter((l) => l !== line) : [...prev, line]))
          }
          onCreate={create}
          onBack={() => setParsed(null)}
        />
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.sm }}>
            <View style={{ flex: 1 }}>
              {/* Las dos últimas palabras juntas, para que «IA» no quede sola en su renglón. */}
              <ScreenTitle room={230}>{t.titles.aiRoutine.replace(/ (?=\S+$)/, '\u00a0')}</ScreenTitle>
            </View>
            <Icon name="ai" size={64} />
          </View>
          <Card style={{ paddingVertical: 18, paddingHorizontal: space.lg, gap: space.md }}>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <NumberBox on n={1} size={34} />
              <Txt style={{ flex: 1, marginTop: 5 }}>{k.step1}</Txt>
            </View>
            {body && body.discomforts.length + body.indications.length > 0 ? (
              <Pressable
                accessibilityRole="checkbox"
                aria-checked={withBody}
                accessibilityLabel={t.discomfort.ai.include}
                onPress={() => setWithBody((v) => !v)}
                style={{ flexDirection: 'row', gap: space.md, minHeight: touch }}>
                <CheckMark on={withBody} />
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: '600' }}>{t.discomfort.ai.include}</Txt>
                  <Txt variant="small" muted>
                    {t.discomfort.ai.includeHint}
                  </Txt>
                </View>
              </Pressable>
            ) : null}
            <View style={{ gap: space.sm }}>
              <Button
                title={k.share}
                icon="copy"
                disabled={!names.length}
                onPress={async () => setNotice((await copyText(prompt)) ? k.copied : k.shareFailed)}
              />
              <Button
                kind="secondary"
                icon="card"
                title={showPrompt ? k.hidePrompt : k.showPrompt}
                onPress={() => setShowPrompt((v) => !v)}
              />
            </View>
            {notice ? (
              <Txt variant="small" muted accessibilityLiveRegion="polite">
                {notice}
              </Txt>
            ) : null}
            {showPrompt ? (
              <Txt variant="small" muted selectable>
                {prompt}
              </Txt>
            ) : null}
          </Card>
          <Card style={{ paddingVertical: 18, paddingHorizontal: space.lg, gap: 14, marginTop: -space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <NumberBox on n={2} size={34} />
              <Txt style={{ flex: 1 }}>{k.step2}</Txt>
            </View>
            <Input
              multiline
              value={text}
              onChangeText={setText}
              placeholder={k.placeholder}
              placeholderTextColor={c.textFaint}
              accessibilityLabel={k.step2}
              autoCapitalize="none"
              autoCorrect={false}
              textAlignVertical="top"
              style={[
                withTypeface({ fontSize: 15 }),
                {
                  minHeight: 180,
                  padding: 14,
                  borderRadius: radius.md,
                  backgroundColor: c.surfaceRaised,
                  color: c.text,
                },
              ]}
            />
            {problem ? <Warning>{problem}</Warning> : null}
            <Button title={k.review} disabled={!text.trim()} onPress={review} />
          </Card>
        </>
      )}
    </ScrollView>
  );
}
