// Crear una rutina con ayuda de una IA: copiar las instrucciones, pegar la respuesta, revisar y crear.
// La app no se conecta a ninguna IA: la persona copia y pega el texto (ver docs/ideas.md y CLAUDE.md).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, TextInput, View } from 'react-native';

import { useT } from '@/i18n';
import { listExercises } from '@/db/catalog';
import { getProfile } from '@/db/profile';
import { type Chosen, createFromText, matchExercises } from '@/db/routine-text';
import type { Profile } from '@/domain/profile';
import { type TextRoutine, parseRoutineText } from '@/domain/routine-text';
import { contentWidth, radius, space, touch, useTheme } from '@/theme';
import { AiReview } from '@/ui/ai-review';
import { bodyForAi } from '@/ui/discomfort-ui';
import { LeaveDialog, useLeaveGuard } from '@/ui/leave-guard';
import { Button, Txt } from '@/ui/primitives';
import { SmallButton } from '@/ui/today-editor';
import { useBody } from '@/ui/use-body';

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
  const [profile, setProfile] = useState<Profile | null>(null);
  const { body } = useBody();
  // Datos de salud: solo van en el texto si la persona marca la casilla.
  const [withBody, setWithBody] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<TextRoutine | null>(null);
  const [chosen, setChosen] = useState<Chosen>({});
  const [removed, setRemoved] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const guard = useLeaveGuard(text.trim() !== '');

  useEffect(() => {
    let alive = true;
    listExercises(db).then(
      (list) => alive && setNames(list.map((e) => e.name).sort((a, b) => a.localeCompare(b, 'es'))),
    );
    getProfile(db).then((p) => alive && setProfile(p));
    return () => {
      alive = false;
    };
  }, [db]);

  // Al volver de crear un ejercicio, se reconoce solo (los elegidos a mano se conservan).
  useFocusEffect(
    useCallback(() => {
      if (!parsed) return;
      let alive = true;
      matchExercises(db, parsed).then((found) => alive && setChosen((prev) => ({ ...found, ...prev })));
      return () => {
        alive = false;
      };
    }, [db, parsed]),
  );

  const prompt = k.prompt(
    names,
    profile?.goal ? t.profile.goals[profile.goal] : null,
    profile?.level ? t.profile.levels[profile.level] : null,
    withBody && body ? bodyForAi(body, t) || null : null,
  );
  const review = async () => {
    const p = parseRoutineText(text);
    if (!p.days.some((d) => d.exercises.length)) {
      setNotice(k.nothing);
      return;
    }
    setNotice(null);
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
      contentContainerStyle={[contentWidth, { padding: space.lg, gap: space.md, paddingBottom: space.xxl }]}
      keyboardShouldPersistTaps="handled">
      <LeaveDialog visible={guard.asking} onDiscard={() => guard.leave(() => router.back())} onStay={guard.stay} />
      {parsed ? (
        <AiReview
          parsed={parsed}
          chosen={chosen}
          removed={removed}
          busy={busy}
          onChoose={(line, ex) => setChosen((prev) => ({ ...prev, [line]: ex }))}
          onRemove={(line) =>
            setRemoved((prev) => (prev.includes(line) ? prev.filter((l) => l !== line) : [...prev, line]))
          }
          onCreate={create}
          onBack={() => setParsed(null)}
        />
      ) : (
        <>
          <Txt>{k.step1}</Txt>
          {body && body.discomforts.length + body.indications.length > 0 ? (
            <Pressable
              accessibilityRole="checkbox"
              aria-checked={withBody}
              accessibilityLabel={t.discomfort.ai.include}
              onPress={() => setWithBody((v) => !v)}
              style={{ flexDirection: 'row', gap: space.md, minHeight: touch }}>
              <Ionicons name={withBody ? 'checkbox' : 'square-outline'} size={24} color={c.text} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '700' }}>{t.discomfort.ai.include}</Txt>
                <Txt variant="small" muted>
                  {t.discomfort.ai.includeHint}
                </Txt>
              </View>
            </Pressable>
          ) : null}
          <Button
            title={k.share}
            disabled={!names.length}
            onPress={async () => setNotice((await copyText(prompt)) ? k.copied : k.shareFailed)}
          />
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={showPrompt ? k.hidePrompt : k.showPrompt} onPress={() => setShowPrompt((v) => !v)} />
          </View>
          {showPrompt ? (
            <Txt variant="small" muted selectable>
              {prompt}
            </Txt>
          ) : null}
          <Txt style={{ marginTop: space.md }}>{k.step2}</Txt>
          <TextInput
            multiline
            value={text}
            onChangeText={setText}
            placeholder={k.placeholder}
            placeholderTextColor={c.textFaint}
            autoCapitalize="none"
            autoCorrect={false}
            textAlignVertical="top"
            style={{
              minHeight: 180,
              padding: space.md,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.surface,
              color: c.text,
              fontSize: 14,
            }}
          />
          {notice ? (
            <Txt variant="small" style={{ color: c.textMuted }}>
              {notice}
            </Txt>
          ) : null}
          <Button title={k.review} kind="secondary" disabled={!text.trim()} onPress={review} />
        </>
      )}
    </ScrollView>
  );
}
