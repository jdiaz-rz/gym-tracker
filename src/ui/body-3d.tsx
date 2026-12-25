// El cuerpo de Progreso, en 2D o 3D: cada músculo se pinta con el color de su rango o, en «Esta semana», del gris
// al rojo según sus series de los últimos 7 días. Al tocar uno sale su tarjeta.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { BODY_3D_KEY } from '@/db/machine-3d';
import { type MuscleExercise, loadMuscleExercises, loadMuscleWork } from '@/db/muscle-work';
import type { ExerciseRecord, GoalView } from '@/db/progress';
import { type Ranks, loadRanks } from '@/db/ranks';
import { getSetting, setSetting } from '@/db/settings';
import { MUSCLES, type Muscle } from '@/domain/anatomy';
import type { MuscleRank } from '@/domain/ranks';
import { type Work, type WorkLevel, levelOf } from '@/domain/muscle-work';
import { space, touch, useTheme } from '@/theme';
import { BodyFlat } from '@/ui/body-flat';
import { BodyTurn } from '@/ui/body-turn';
import { useFigureSex } from '@/ui/current-figure';
import { RankCard, WorkCard } from '@/ui/muscle-card';
import { Button, Card, Segments, Txt } from '@/ui/primitives';
import { NO_RANK_TONES, RANK_TONES, WORK_TONES } from '@/ui/rank-colors';
import { RankGuide, RankList, WorkList, WorkSquare } from '@/ui/rank-list';
import { closedBy3D } from '@/ui/safe-scene';
import { Icon } from '@/ui/icon';

const HEIGHT = 420;
/** En 3D lo que no tiene color va más claro, para que se vea la forma. */
const PLAIN_3D = '#5A5A5A';
const LEVELS: WorkLevel[] = [0, 1, 2, 3];

/** Versiones del cuerpo: plano, como en el diseño de Julián, o en 3D. */
const VIEWS = ['plano', 'dibujo'] as const;
export type BodyView = (typeof VIEWS)[number];
const VIEW_KEY = 'body_view';
const isView = (v: string | null): v is BodyView => VIEWS.some((x) => x === v);

/** Qué pinta el cuerpo. */
const MODES = ['rangos', 'semana'] as const;
type Mode = (typeof MODES)[number];
const MODE_KEY = 'body_mode';

type State = {
  work: Record<Muscle, Work>;
  exercises: Partial<Record<Muscle, MuscleExercise[]>>;
  ranks: Ranks;
  view: BodyView;
  mode: Mode;
  on3D: boolean;
};
type Props = { records: ExerciseRecord[]; goals: GoalView[]; today: string };

export function BodySection({ records, goals, today }: Props) {
  const db = useSQLiteContext();
  const t = useT();
  const k = t.body3d;
  const [state, setState] = useState<State | null>(null);
  const [selected, setSelected] = useState<Muscle | null>(null);
  const sex = useFigureSex();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      closedBy3D(db).then(async () => {
        const saved = await getSetting(db, VIEW_KEY);
        // El 3D es un solo cuerpo: quien no ha elegido y usa el de mujer empieza en 2D.
        const view = isView(saved) ? saved : sex === 'mujer' ? 'plano' : 'dibujo';
        // Si el 3D llegó a cerrar la app, queda apagado hasta que se pida.
        const on3D = (await getSetting(db, BODY_3D_KEY)) !== '0';
        const mode = (await getSetting(db, MODE_KEY)) === 'semana' ? 'semana' : 'rangos';
        const [work, exercises, ranks] = await Promise.all([
          loadMuscleWork(db, today),
          loadMuscleExercises(db, today),
          loadRanks(db),
        ]);
        if (alive) setState({ work, exercises, ranks, view, mode, on3D });
      });
      return () => {
        alive = false;
      };
    }, [db, today, sex]),
  );
  if (state === null) return <View style={{ height: HEIGHT }} />;

  const { work, exercises, ranks, view, mode, on3D } = state;
  const week = mode === 'semana';
  const byMuscle = <T,>(of: (m: Muscle) => T) =>
    Object.fromEntries(MUSCLES.map((m) => [m, of(m)])) as Record<Muscle, T>;
  const tones = (m: Muscle) => {
    if (week) return levelOf(work[m]) === 0 ? null : WORK_TONES[levelOf(work[m])];
    const now = ranks.muscles?.[m];
    return now ? RANK_TONES[now.rank] : null;
  };
  // Siempre hay una tarjeta a la vista, como en el diseño: la del pecho o, si no tiene nada, la del que más tiene.
  const shown = selected ?? (week ? mostWorked(work) : ranks.muscles ? firstMuscle(ranks.muscles) : null);
  const select = (m: Muscle | null) => setSelected((now) => (m === now ? null : m));
  const openExercises = (m: Muscle) => router.navigate({ pathname: '/ejercicios', params: { musculo: m } });
  return (
    <View>
      <Card style={{ padding: 10, paddingBottom: space.lg }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Segments
              options={MODES.map((m) => ({ value: m, label: t.ranks.modes[m] }))}
              value={mode}
              onChange={(m) => {
                setState({ ...state, mode: m });
                setSetting(db, MODE_KEY, m);
              }}
            />
          </View>
          <View style={{ width: 104 }}>
            <Segments
              options={VIEWS.map((v) => ({ value: v, label: k.views[v] }))}
              value={view}
              onChange={(v) => {
                setState({ ...state, view: v });
                setSetting(db, VIEW_KEY, v);
              }}
            />
          </View>
        </View>
        {view === 'plano' || on3D ? (
          <View style={{ height: HEIGHT, marginTop: space.md, overflow: 'hidden' }}>
            {view === 'plano' ? (
              <BodyFlat
                colors={byMuscle((m) => tones(m) ?? NO_RANK_TONES)}
                plain={NO_RANK_TONES}
                selected={shown}
                onSelect={select}
                label={week ? k.a11y : t.ranks.a11y}
              />
            ) : (
              <BodyTurn
                colors={byMuscle((m) => tones(m)?.base ?? PLAIN_3D)}
                selected={selected}
                onSelect={select}
                label={week ? k.a11y : t.ranks.a11y}
              />
            )}
          </View>
        ) : (
          <View style={{ padding: space.md }}>
            <Off
              onShow={() => {
                setState({ ...state, on3D: true });
                setSetting(db, BODY_3D_KEY, '1');
              }}
            />
          </View>
        )}
        {week ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'center',
              columnGap: 14,
              rowGap: space.xs,
            }}>
            {LEVELS.map((l) => (
              <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <WorkSquare level={l} />
                <Txt variant="small" muted style={{ fontSize: 13 }}>
                  {k.levels[l]}
                </Txt>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      {!week && ranks.person === null ? (
        <Card style={{ marginTop: space.sm, padding: space.lg, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Icon name="profile" size={32} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="subheading">{t.ranks.needProfileTitle}</Txt>
              <Txt variant="small" muted>
                {t.ranks.needProfile}
              </Txt>
            </View>
          </View>
          <Button
            title={t.ranks.completeProfile}
            onPress={() => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'perfil' } })}
          />
        </Card>
      ) : null}
      {shown && week ? (
        <WorkCard
          muscle={shown}
          work={work[shown]}
          exercises={exercises[shown] ?? []}
          onExercises={() => openExercises(shown)}
        />
      ) : shown ? (
        <RankCard
          muscle={shown}
          records={records}
          goals={goals}
          ranks={ranks}
          today={today}
          onExercises={() => openExercises(shown)}
        />
      ) : week ? (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {view === 'plano' ? k.hintFlat : k.hint}
        </Txt>
      ) : null}
      <View style={{ marginTop: space.md }}>
        {week ? (
          <WorkList work={work} onSelect={setSelected} />
        ) : ranks.muscles ? (
          <RankList ranks={ranks.muscles} onSelect={setSelected} />
        ) : null}
        {week ? null : <RankGuide note={ranks.person?.birthDate ? t.ranks.compared : t.ranks.comparedNoAge} />}
      </View>
    </View>
  );
}

function mostWorked(work: Record<Muscle, Work>): Muscle | null {
  const total = (m: Muscle) => work[m].direct + work[m].support / 2;
  const best = MUSCLES.reduce((a, m) => (total(m) > total(a) ? m : a), 'pecho');
  return total(best) > 0 ? best : null;
}

function firstMuscle(ranks: Record<Muscle, MuscleRank | null>): Muscle {
  const score = (m: Muscle) => ranks[m]?.score ?? -1;
  return ranks.pecho ? 'pecho' : MUSCLES.reduce((best, m) => (score(m) > score(best) ? m : best), 'pecho');
}

function Off({ onShow }: { onShow: () => void }) {
  const c = useTheme();
  const k = useT().body3d;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={onShow}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch }}>
        <Icon name="profile" size={20} color={c.textMuted} />
        <Txt variant="small" muted>
          {k.show}
        </Txt>
      </Pressable>
      <Txt variant="small" style={{ color: c.textFaint }}>
        {k.closedApp}
      </Txt>
    </View>
  );
}
