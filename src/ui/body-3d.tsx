// El cuerpo de Progreso, en 2D o 3D: cada músculo se pinta con el color de su rango o, en «Esta semana», del gris
// al rojo según sus series de los últimos 7 días. Al tocar uno sale su tarjeta.
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { BODY_3D_KEY } from '@/db/machine-3d';
import { loadMuscleWork } from '@/db/muscle-work';
import type { ExerciseRecord, GoalView } from '@/db/progress';
import { type Ranks, loadRanks } from '@/db/ranks';
import { getSetting, setSetting } from '@/db/settings';
import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { type Work, type WorkLevel, levelOf } from '@/domain/muscle-work';
import { RANKS } from '@/domain/ranks';
import { radius, space, touch, useTheme } from '@/theme';
import { BodyFlat, FLAT_PLAIN } from '@/ui/body-flat';
import { BodyTurn } from '@/ui/body-turn';
import { MuscleCard } from '@/ui/muscle-card';
import { Button, Chip, Txt } from '@/ui/primitives';
import { RANK_COLORS } from '@/ui/rank-colors';
import { closedBy3D } from '@/ui/safe-scene';

const HEIGHT = 420;
const LEVEL_COLORS: Record<WorkLevel, string> = { 0: '#5A5A5A', 1: '#6E2B2B', 2: '#9C2222', 3: '#D92B2B' };
/** En el 2D lo que no se ha trabajado va del mismo gris que el resto del cuerpo, como en el diseño. */
const FLAT_COLORS = { ...LEVEL_COLORS, 0: FLAT_PLAIN };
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

type State = { work: Record<Muscle, Work>; ranks: Ranks; view: BodyView; mode: Mode; on3D: boolean };
type Props = { records: ExerciseRecord[]; goals: GoalView[]; today: string };

export function BodySection({ records, goals, today }: Props) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.body3d;
  const [state, setState] = useState<State | null>(null);
  const [selected, setSelected] = useState<Muscle | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      closedBy3D(db).then(async () => {
        const view = await getSetting(db, VIEW_KEY);
        // Si el 3D llegó a cerrar la app, queda apagado hasta que se pida.
        const on3D = (await getSetting(db, BODY_3D_KEY)) !== '0';
        const mode = (await getSetting(db, MODE_KEY)) === 'semana' ? 'semana' : 'rangos';
        const [work, ranks] = await Promise.all([loadMuscleWork(db, today), loadRanks(db)]);
        if (alive) setState({ work, ranks, view: isView(view) ? view : 'dibujo', mode, on3D });
      });
      return () => {
        alive = false;
      };
    }, [db, today]),
  );
  if (state === null) return <View style={{ height: HEIGHT }} />;

  const { work, ranks, view, mode, on3D } = state;
  const levels = view === 'plano' ? FLAT_COLORS : LEVEL_COLORS;
  const colorOf = (m: Muscle) => {
    if (mode === 'semana') return levels[levelOf(work[m])];
    const now = ranks.muscles?.[m];
    return now ? RANK_COLORS[now.rank] : levels[0];
  };
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, colorOf(m)])) as Record<Muscle, string>;
  const legend =
    mode === 'semana'
      ? LEVELS.map((l) => ({ color: levels[l], label: k.levels[l] }))
      : [
          { color: levels[0], label: t.ranks.none },
          ...RANKS.map((r) => ({ color: RANK_COLORS[r], label: t.ranks.names[r] })),
        ];
  const hint =
    mode === 'semana'
      ? view === 'plano'
        ? k.hintFlat
        : k.hint
      : ranks.person?.birthYear
        ? t.ranks.hint
        : t.ranks.hintNoAge;
  const select = (m: Muscle | null) => setSelected((now) => (m === now ? null : m));
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {MODES.map((m) => (
          <Chip
            key={m}
            label={t.ranks.modes[m]}
            selected={m === mode}
            onPress={() => {
              setState({ ...state, mode: m });
              setSetting(db, MODE_KEY, m);
            }}
          />
        ))}
        <View style={{ flex: 1 }} />
        {VIEWS.map((v) => (
          <Chip
            key={v}
            label={k.views[v]}
            selected={v === view}
            onPress={() => {
              setState({ ...state, view: v });
              setSetting(db, VIEW_KEY, v);
            }}
          />
        ))}
      </View>
      {view === 'plano' || on3D ? (
        <View style={{ height: HEIGHT, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.surface }}>
          {view === 'plano' ? (
            <BodyFlat
              colors={colors}
              selected={selected}
              onSelect={select}
              label={mode === 'semana' ? k.a11y : t.ranks.a11y}
            />
          ) : (
            <BodyTurn colors={colors} selected={selected} onSelect={select} />
          )}
        </View>
      ) : (
        <Off
          onShow={() => {
            setState({ ...state, on3D: true });
            setSetting(db, BODY_3D_KEY, '1');
          }}
        />
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs }}>
        {legend.map((l) => (
          <View key={l.label} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 }}>
            <View style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: l.color }} />
            <Txt variant="small" muted>
              {l.label}
            </Txt>
          </View>
        ))}
      </View>
      {mode === 'rangos' && ranks.person === null ? (
        <View style={{ gap: space.sm }}>
          <Txt variant="small" muted>
            {t.ranks.needProfile}
          </Txt>
          <Button
            kind="secondary"
            title={t.ranks.completeProfile}
            onPress={() => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'perfil' } })}
          />
        </View>
      ) : null}
      {selected ? (
        <MuscleCard
          muscle={selected}
          work={work[selected]}
          records={records}
          goals={goals}
          ranks={ranks}
          today={today}
          onExercises={() => router.navigate({ pathname: '/ejercicios', params: { musculo: selected } })}
        />
      ) : mode === 'rangos' && ranks.person === null ? null : (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {hint}
        </Txt>
      )}
    </View>
  );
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
        <Ionicons name="body-outline" size={20} color={c.textMuted} />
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
