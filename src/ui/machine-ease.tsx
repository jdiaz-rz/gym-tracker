// Cuánto cuesta el mismo peso en esta máquina frente a peso libre u otra máquina: en la ficha, con su corrección a mano,
// y en la hoja de hoy, con cuánto empezar al cambiar de variante.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { type LiftVariant, loadEases, setVariantEase } from '@/db/machine-ease';
import { type RepsWanted, type Start, startFor } from '@/domain/busy';
import { isMachine } from '@/domain/catalog';
import {
  type Hint,
  factorFor,
  factorInto,
  hintFor,
  lastBest,
  machineEases,
  referenceFor,
  sameEffort,
  twinOf,
  twinsKnown,
} from '@/domain/machine-ease';
import { MACHINE_ONLY, RANK_LIFTS } from '@/domain/rank-lifts';
import { movesBody } from '@/domain/ranks';
import { loadText } from '@/domain/logging';
import { roundLoad, toKg } from '@/domain/units';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { CenteredInput } from '@/ui/centered-input';
import { Icon } from '@/ui/icon';
import { Button, Txt, withTypeface } from '@/ui/primitives';

type Data = Awaited<ReturnType<typeof loadEases>>;

function useEases(version: number) {
  const db = useSQLiteContext();
  const [data, setData] = useState<Data | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (version < 0) return;
      let alive = true;
      loadEases(db).then((d) => alive && setData(d));
      return () => {
        alive = false;
      };
    }, [db, version]),
  );
  return data;
}

const weightOf = (kg: number, v: LiftVariant, t: Dict) => {
  const load = `${loadText(kg, v.unit, t)} ${v.unit}`;
  return v.dumbbellPair ? t.ease.each(load) : load;
};

/** Solo la primera letra: «remo en T», «máquina Smith». */
const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

/** «press de banca (barra)», o solo «máquina 2» si es del mismo ejercicio. */
const nameOf = (v: LiftVariant, from: LiftVariant) => {
  const own = v.brand ? `${v.variantName} (${v.brand})` : v.variantName;
  if (v.exerciseId === from.exerciseId && isMachine(v.equipment)) return own;
  const same = lower(v.exerciseName);
  return movesBody(v.lift) ? same : `${same} (${lower(v.variantName)})`;
};

const equalText = (hereKg: number, here: LiftVariant, thereKg: number, there: LiftVariant, t: Dict) =>
  (movesBody(there.lift) ? t.ease.equalBody : t.ease.equal)(
    weightOf(hereKg, here, t),
    weightOf(roundLoad(thereKg, there), there, t),
    nameOf(there, here),
  );

/** En la ficha de una máquina. `version` cambia al agregar o borrar variantes. */
export function EaseSection({ variantId, version }: { variantId: string; version: number }) {
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.ease;
  const [changed, setChanged] = useState(0);
  const [draft, setDraft] = useState<string | null>(null);
  const data = useEases(version + changed);
  const v = data?.variants.find((x) => x.id === variantId);
  if (!data || !v) return null;
  const ease = data.eases[v.id];
  const find = (id: string | null) => data.variants.find((x) => x.id === id) ?? null;
  const free = find(referenceFor(v, data.variants)?.id ?? null);
  const twin = find(twinOf(v, data)?.id ?? null);
  // Corregida a mano se sigue mostrando contra lo mismo que cuando se mide sola.
  const against =
    ease?.how === 'mano'
      ? machineEases(
          data.variants.map((x) => (x.id === v.id ? { ...x, manual: null } : x)),
          data.sets,
          data.person,
        )[v.id].against
      : ease?.against;
  const other = find(against ?? null) ?? free ?? twin;
  // Sin peso libre con que medirla, la de fábrica es la de partida: lo que se corrige es siempre la otra.
  const target = !free && other && v.id === v.lift ? other : v;
  const manual = target.manual !== null;
  const known = !other || free || other.lift !== v.lift || twinsKnown(v, other, data);
  const own = lastBest(v.id, data.sets, data.person);
  const kg = own && other && known ? sameEffort(own, other, data) : null;
  // Para decirlo a mano sirve una serie de cualquiera de las dos.
  const theirs = !own && !free && other ? lastBest(other.id, data.sets, data.person) : null;
  const set = own ?? theirs;
  const [from, to] = own ? [v, other] : [other, v];
  const typed = Number((draft ?? '').replace(',', '.'));
  const typedKg = to && Number.isFinite(typed) ? toKg(typed, to.unit) : 0;
  const factor =
    set && from && to
      ? target.id === from.id
        ? factorFor(set, from, to, typedKg, data)
        : factorInto(set, from, to, typedKg, data)
      : null;
  const start = set && from && to && known ? sameEffort(set, to, data) : null;
  const canFix = set !== null && other !== null && v.lift in RANK_LIFTS && (!free || kg !== null);

  const save = async (value: number | null) => {
    await setVariantEase(db, target.id, value);
    setDraft(null);
    setChanged((n) => n + 1);
  };

  const weeks = ease?.weeks || (other && data.eases[other.id]?.weeks) || 0;
  const note = !other
    ? k.alone
    : manual
      ? k.manual
      : !known
        ? k.unknown(nameOf(other, v), canFix)
        : ease?.how === 'libre'
          ? k.measured(weeks)
          : ease?.how === 'parecido'
            ? k.similar(weeks)
            : ease?.how === 'hermana' || !free
              ? k.sibling(weeks)
              : kg === null
                ? k.toMeasure(nameOf(other, v), twin !== null)
                : k.typical(nameOf(other, v)) + (twin ? ` ${k.orTwin}` : '');
  const counts = ease?.trusted && !MACHINE_ONLY.includes(v.muscle);
  // A la izquierda, la serie que se conoce; a la derecha, a cuánto equivale.
  const load = (weightKg: number, x: LiftVariant) => `${loadText(weightKg, x.unit, t)} ${x.unit}`;
  const extra = other ? (movesBody(other.lift) ? k.withBody : other.dumbbellPair ? k.eachHand : '') : '';
  const there = other ? nameOf(other, v) + extra : '';
  const right = own ? (kg === null || !other ? null : load(roundLoad(kg, other), other)) : null;
  const sides: [Side, Side] =
    theirs && other
      ? [
          { value: load(theirs.weightKg, other), name: k.on(there) },
          { value: start === null ? null : load(roundLoad(start, v), v), name: k.here },
        ]
      : [
          { value: own ? load(own.weightKg, v) : null, name: k.here },
          { value: right, name: there.charAt(0).toUpperCase() + there.slice(1) },
        ];
  const spoken =
    own && other && kg !== null
      ? equalText(own.weightKg, v, kg, other, t)
      : theirs && other && start !== null
        ? k.equalThere(weightOf(theirs.weightKg, other, t), weightOf(roundLoad(start, v), v, t), nameOf(other, v))
        : undefined;
  // Con una de las dos sin saber no hay qué comparar: basta con decir cómo se mide.
  const comparable = sides.every((s) => s.value !== null);
  const editing = canFix && draft !== null && set && from && to ? to : null;
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: 6 }}>
      <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Txt accessibilityRole="header" style={{ flex: 1, fontWeight: '600' }}>
          {k.title}
        </Txt>
        {canFix && draft === null ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setDraft(start === null || !to ? '' : loadText(roundLoad(start, to), to.unit, t))}
            style={({ pressed }) => ({
              minHeight: 44,
              marginRight: -10,
              paddingHorizontal: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 7,
              opacity: pressed ? 0.6 : 1,
            })}>
            <Icon name="edit" size={20} />
            <Txt variant="small" style={{ fontWeight: '600' }}>
              {known ? k.fix : k.tell}
            </Txt>
          </Pressable>
        ) : null}
      </View>
      {editing && set && from ? (
        <Txt style={{ marginBottom: 10 }}>
          {own
            ? k.fixQuestion(weightOf(set.weightKg, from, t), nameOf(editing, from))
            : k.fixHere(weightOf(set.weightKg, from, t), nameOf(from, editing))}
          {movesBody(editing.lift) ? ` ${k.fixBody}` : ''}
        </Txt>
      ) : null}
      {comparable || editing ? (
        <Compare
          sides={sides}
          label={spoken}
          field={
            editing ? (
              <View style={{ marginTop: -6, marginLeft: -8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <CenteredInput
                  value={draft ?? ''}
                  onChangeText={setDraft}
                  keyboardType="decimal-pad"
                  selectTextOnFocus
                  autoFocus
                  accessibilityLabel={k.fix}
                  style={[
                    withTypeface({ fontSize: 24, letterSpacing: -0.5 }, 600, 118),
                    {
                      width: 84,
                      height: 44,
                      paddingVertical: 0,
                      paddingHorizontal: space.sm,
                      borderRadius: space.md,
                      borderWidth: 1.5,
                      borderColor: c.accentBright,
                      backgroundColor: c.tone('#0F0F0F'),
                      color: c.text,
                    },
                  ]}
                />
                <Txt muted>{editing.unit}</Txt>
              </View>
            ) : null
          }
        />
      ) : null}
      {editing ? null : (
        <Txt variant="small" muted style={{ marginTop: comparable ? 10 : 0 }}>
          {counts ? `${note} ${k.ranks}` : note}
        </Txt>
      )}
      {canFix && manual && draft === null ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => save(null)}
          style={({ pressed }) => ({
            minHeight: 44,
            marginBottom: -8,
            alignSelf: 'flex-start',
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}>
          <Txt variant="small" style={{ fontWeight: '600', textDecorationLine: 'underline' }}>
            {k.auto}
          </Txt>
        </Pressable>
      ) : null}
      {editing ? (
        <View style={{ marginTop: space.md, flexDirection: 'row', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <Button tight kind="secondary" title={t.common.cancel} onPress={() => setDraft(null)} />
          </View>
          <View style={{ flex: 1.4 }}>
            <Button tight title={t.common.save} disabled={factor === null} onPress={() => save(factor)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

type Side = { value: string | null; name: string };

/** «40 kg aquí ≈ 57,5 kg en press inclinado», en grande. `field` va en lugar del segundo número al corregirlo. */
function Compare({ sides, label, field }: { sides: [Side, Side]; label?: string; field: ReactNode }) {
  const c = useTheme();
  const side = ({ value, name }: Side, instead: ReactNode) => (
    <>
      {instead ?? (
        <Txt
          numberOfLines={1}
          variant="number"
          // Con una cifra más, un poco más pequeño para que quepa en una línea.
          style={{
            fontSize: (value?.length ?? 0) > 7 ? 21 : 27,
            lineHeight: 31,
          }}>
          {value}
        </Txt>
      )}
      <Txt variant="small" muted style={{ marginTop: 3 }}>
        {name}
      </Txt>
    </>
  );
  return (
    <View
      accessible={!field}
      accessibilityLabel={field ? undefined : label}
      style={{
        marginTop: 2,
        padding: 14,
        borderRadius: 16,
        backgroundColor: c.panel,
        flexDirection: 'row',
        gap: space.md,
      }}>
      <View style={{ flex: 1 }}>{side(sides[0], null)}</View>
      <View style={{ paddingTop: 3 }}>
        <Icon name="about" size={26} />
      </View>
      <View style={{ flex: 1.15 }}>{side(sides[1], field)}</View>
    </View>
  );
}

function hintText(hint: Hint, v: LiftVariant, data: Data, t: Dict): string {
  if (hint.kind === 'nueva') return t.ease.firstMore;
  const other = data.variants.find((x) => x.id === hint.other.id)!;
  if (hint.kind === 'igual') return equalText(hint.set.weightKg, v, hint.kg, other, t);
  const reps = ` × ${hint.set.reps}`;
  const text = t.ease.start(
    nameOf({ ...other, equipment: 'maquina' }, v),
    weightOf(hint.set.weightKg, other, t) + reps,
    weightOf(roundLoad(hint.kg, v), v, t) + reps,
  );
  return hint.rough ? `${text} ${t.ease.rough}` : text;
}

/** Un ejercicio que hoy reemplaza a otro y nunca se ha hecho: con cuánto empezar y de dónde sale. */
function startText(start: Start, v: LiftVariant, data: Data, t: Dict): string {
  const other = data.variants.find((x) => x.id === start.other.id)!;
  const text = t.ease.start(
    nameOf(other, v),
    `${weightOf(start.set.weightKg, other, t)} × ${start.set.reps}`,
    `${weightOf(roundLoad(start.kg, v), v, t)} × ${start.reps}`,
  );
  return `${text} ${t.ease.rough}`;
}

/**
 * En la hoja de hoy, debajo de las variantes. `version` cambia al anotar. `instead`: las repeticiones que tocan, si hoy
 * reemplaza a otro ejercicio.
 */
export function EaseHint({
  variantId,
  version,
  instead,
}: {
  variantId: string;
  version: number;
  instead?: RepsWanted | null;
}) {
  const t = useT();
  const c = useTheme();
  const data = useEases(version);
  const v = data?.variants.find((x) => x.id === variantId);
  const hint = data && v ? hintFor(v, data) : null;
  const start = data && v && !hint && instead ? startFor(v, instead, data) : null;
  if (!data || !v || (!hint && !start)) return null;
  const isNew = hint?.kind === 'nueva';
  return (
    <View style={{ marginTop: 10, flexDirection: 'row', gap: 10 }}>
      <Icon name="about" size={20} mono={isNew} color={isNew ? c.tone('#8F8F8F') : undefined} />
      <Txt variant="small" style={{ flex: 1, color: c.textSoft }}>
        {isNew ? (
          <Txt variant="small" style={{ fontWeight: '600' }}>
            {t.ease.first}{' '}
          </Txt>
        ) : null}
        {hint ? hintText(hint, v, data, t) : start && startText(start, v, data, t)}
      </Txt>
    </View>
  );
}
