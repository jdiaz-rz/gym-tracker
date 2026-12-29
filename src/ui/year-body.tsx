// El cuerpo en 3D del resumen del año: con los rangos de ahora y, si hay contra qué comparar, con los de cuando empezó.
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BODY_3D_KEY } from '@/db/machine-3d';
import { getSetting } from '@/db/settings';
import type { YearBody as Bodies } from '@/db/year';
import { MUSCLES, type Muscle } from '@/domain/anatomy';
import type { Works } from '@/domain/muscle-work';
import { type RankChange, rankChanges, workLevels } from '@/domain/year';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { BodyFlat } from '@/ui/body-flat';
import { BodyTurn } from '@/ui/body-turn';
import { closedBy3D } from '@/ui/guard-3d';
import { Icon } from '@/ui/icon';
import { Card, SmallButton, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { RANK_TONES, type Tones, useRankColors } from '@/ui/rank-colors';
import { RankEmblem } from '@/ui/rank-emblem';

const HEIGHT = 360;
/** Los cambios que se ven sin desplegar. */
const SHORT = 3;

/** Si el 3D llegó a cerrar la app queda apagado, y se muestra el plano. Null mientras se sabe. */
function useOn3D(): boolean | null {
  const db = useSQLiteContext();
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    closedBy3D(db)
      .then(() => getSetting(db, BODY_3D_KEY))
      .then((saved) => alive && setOn(saved !== '0'));
    return () => {
      alive = false;
    };
  }, [db]);
  return on;
}

export function YearBody({ body, work, current }: { body: Bodies | null; work: Works; current: boolean }) {
  const t = useT();
  const k = t.year;
  const c = useTheme();
  const colors = useRankColors();
  const on3D = useOn3D();
  const [when, setWhen] = useState<'antes' | 'ahora'>('ahora');
  const [touched, setTouched] = useState<Muscle | null>(null);
  const [open, setOpen] = useState(false);

  const ranked = body !== null && MUSCLES.some((m) => body.now[m]);
  const changes = ranked && body.then ? rankChanges(body.then.ranks, body.now) : [];
  // Con los dos cuerpos iguales no hay nada que comparar.
  const before = changes.length ? body!.then : null;
  const shown = before && when === 'antes' ? before.ranks : body?.now;
  const levels = workLevels(work);
  const tones = (m: Muscle): Tones | null => {
    if (!ranked) {
      const level = levels[m];
      return level === 0 ? null : colors.work[level];
    }
    const now = shown?.[m];
    return now ? RANK_TONES[now.rank] : null;
  };
  const byMuscle = <T,>(of: (m: Muscle) => T) =>
    Object.fromEntries(MUSCLES.map((m) => [m, of(m)])) as Record<Muscle, T>;
  const names = {
    antes: before?.kind === 'mes' ? k.firstMonth : k.start,
    ahora: current ? k.now : k.end,
  };
  const label = ranked ? k.a11y(names[when]) : k.a11yWork;
  const select = (m: Muscle | null) => setTouched((was) => (was === m ? null : m));
  const plain3D = c.light ? '#D8D8D8' : '#5A5A5A';
  const note = !body
    ? k.byWork
    : !ranked
      ? k.noRanks
      : !body.then
        ? k.noStart
        : changes.length === 0
          ? k.sameRanks
          : null;

  return (
    <Card style={{ padding: 10, paddingBottom: space.lg }}>
      {before ? (
        <Segments
          options={(['antes', 'ahora'] as const).map((value) => ({ value, label: names[value] }))}
          value={when}
          onChange={setWhen}
        />
      ) : null}
      <View style={{ height: HEIGHT, marginTop: before ? space.md : 0, overflow: 'hidden' }}>
        {on3D === null ? null : on3D ? (
          <BodyTurn
            colors={byMuscle((m) => tones(m)?.base ?? plain3D)}
            selected={touched}
            onSelect={select}
            label={label}
          />
        ) : (
          <BodyFlat
            colors={byMuscle((m) => tones(m) ?? colors.none)}
            plain={colors.none}
            selected={touched}
            onSelect={select}
            label={label}
          />
        )}
      </View>
      <View style={{ paddingHorizontal: space.sm }}>
        {touched ? (
          <Txt style={{ textAlign: 'center', marginBottom: space.sm }}>
            <Txt style={{ fontWeight: '600' }}>{t.labels.muscles[touched]}</Txt>
            {ranked ? `, ${(shown?.[touched] ? t.ranks.names[shown[touched].rank] : k.noRank).toLowerCase()}` : ''}
          </Txt>
        ) : null}
        {changes.slice(0, open ? undefined : SHORT).map((change, i) => (
          <Change key={change.muscle} change={change} first={i === 0} />
        ))}
        {!open && changes.length > SHORT ? (
          <View style={{ alignItems: 'flex-start', marginTop: space.xs }}>
            <SmallButton title={k.moreMuscles(changes.length - SHORT)} onPress={() => setOpen(true)} />
          </View>
        ) : null}
        {note ? (
          <Txt variant="small" muted style={{ textAlign: 'center' }}>
            {note}
          </Txt>
        ) : null}
      </View>
    </Card>
  );
}

function Change({ change: { muscle, from, to }, first }: { change: RankChange; first: boolean }) {
  const c = useTheme();
  const colors = useRankColors();
  const t = useT();
  const { names } = t.ranks;
  return (
    <View
      accessible
      style={{
        minHeight: 60,
        paddingVertical: space.sm,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
      }}>
      <View style={{ flex: 1 }}>
        <Txt variant="subheading">{t.labels.muscles[muscle]}</Txt>
      </View>
      {from ? (
        <>
          <RankEmblem rank={from} size={24} />
          <Txt variant="small" muted>
            {names[from]}
          </Txt>
          <Icon name="forward" size={16} color={c.tone('#8F8F8F')} />
        </>
      ) : (
        <Txt variant="small" muted>
          {t.year.first}
        </Txt>
      )}
      <RankEmblem rank={to} size={32} />
      <Txt style={{ minWidth: 62, fontWeight: '600', color: colors.text[to] }}>{names[to]}</Txt>
    </View>
  );
}
