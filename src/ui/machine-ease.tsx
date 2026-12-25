// Cuánto cuesta el mismo peso en esta máquina frente a peso libre u otra máquina: en la ficha, con su corrección a mano,
// y en la hoja de hoy, con cuánto empezar al cambiar de variante.
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { type LiftVariant, loadEases, setVariantEase } from '@/db/machine-ease';
import { isMachine } from '@/domain/catalog';
import { type Hint, factorFor, hintFor, lastBest, machineEases, referenceFor, sameEffort } from '@/domain/machine-ease';
import { MACHINE_ONLY } from '@/domain/rank-lifts';
import { movesBody } from '@/domain/ranks';
import { loadText } from '@/domain/logging';
import { fromKg, toKg } from '@/domain/units';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { ShortField } from '@/ui/fields';
import { Button, SmallButton, Txt } from '@/ui/primitives';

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

/** A una carga que se pueda poner. */
const rounded = (kg: number, v: LiftVariant) =>
  toKg(Math.max(1, Math.round(fromKg(kg, v.unit) / v.increment)) * v.increment, v.unit);

const weightOf = (kg: number, v: LiftVariant, t: Dict) => {
  const load = `${loadText(kg, v.unit, t)} ${v.unit}`;
  return v.dumbbellPair ? t.ease.each(load) : load;
};

/** «press de banca (barra)», o solo «máquina 2» si es del mismo ejercicio. */
const nameOf = (v: LiftVariant, from: LiftVariant) => {
  const own = v.brand ? `${v.variantName} (${v.brand})` : v.variantName;
  if (v.exerciseId === from.exerciseId && isMachine(v.equipment)) return own;
  const same = v.exerciseName.toLowerCase();
  return movesBody(v.lift) ? same : `${same} (${v.variantName.toLowerCase()})`;
};

const equalText = (hereKg: number, here: LiftVariant, thereKg: number, there: LiftVariant, t: Dict) =>
  (movesBody(there.lift) ? t.ease.equalBody : t.ease.equal)(
    weightOf(hereKg, here, t),
    weightOf(rounded(thereKg, there), there, t),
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
  const find = (id: string | null | undefined) => data.variants.find((x) => x.id === id) ?? null;
  const ease = data.eases[v.id];
  // Corregida a mano se sigue mostrando contra lo mismo que cuando se mide sola.
  const against =
    ease?.how === 'mano'
      ? machineEases(
          data.variants.map((x) => (x.id === v.id ? { ...x, manual: null } : x)),
          data.sets,
          data.person,
        )[v.id].against
      : ease?.against;
  const free = referenceFor(v, data.variants);
  const sibling = data.variants.find((x) => x.exerciseId === v.exerciseId && data.eases[x.id]?.against === v.id);
  const other = find(against) ?? find(free?.id) ?? sibling ?? null;
  const own = lastBest(v.id, data.sets, data.person);
  const kg = own && other ? sameEffort(own, other, data) : null;
  const how = ease?.how === 'tipica' && !free && sibling ? 'hermana' : (ease?.how ?? 'tipica');
  const twin = data.variants.some((x) => x.id !== v.id && x.exerciseId === v.exerciseId && x.lift === v.lift);
  const weeks = ease?.weeks || (sibling ? data.eases[sibling.id].weeks : 0);

  const save = async (factor: number | null) => {
    await setVariantEase(db, v.id, factor);
    setDraft(null);
    setChanged((n) => n + 1);
  };
  const typed = Number((draft ?? '').replace(',', '.'));
  const factor =
    own && other && Number.isFinite(typed) ? factorFor(own, v, other, toKg(typed, other.unit), data) : null;

  const note = !other
    ? k.alone
    : how === 'tipica'
      ? (kg === null ? k.toMeasure : k.typical)(nameOf(other, v)) + (twin ? ` ${k.orTwin}` : '')
      : {
          mano: k.manual,
          libre: k.measured(weeks),
          parecido: k.similar(weeks),
          hermana: k.sibling(weeks),
        }[how];
  const counts = ease?.trusted && !MACHINE_ONLY.includes(v.muscle);
  return (
    <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 14 }}>
      <Txt variant="small" muted>
        {k.title}
      </Txt>
      {own && other && kg !== null ? (
        <Txt style={{ fontWeight: '600' }}>{equalText(own.weightKg, v, kg, other, t)}</Txt>
      ) : null}
      <Txt variant="small" muted>
        {counts ? `${note} ${k.ranks}` : note}
      </Txt>
      {own && other && kg !== null && free ? (
        draft === null ? (
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: 4 }}>
            <SmallButton title={k.fix} onPress={() => setDraft(loadText(rounded(kg, other), other.unit, t))} />
            {how === 'mano' ? <SmallButton title={k.auto} onPress={() => save(null)} /> : null}
          </View>
        ) : (
          <View style={{ gap: 10, marginTop: 4 }}>
            <Txt>
              {k.fixQuestion(weightOf(own.weightKg, v, t), nameOf(other, v))}
              {movesBody(other.lift) ? ` ${k.fixBody}` : ''}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <ShortField
                value={draft}
                onChangeText={setDraft}
                keyboardType="decimal-pad"
                selectTextOnFocus
                autoFocus
                accessibilityLabel={k.fix}
                style={{ width: 96 }}
              />
              <Txt muted>{other.unit}</Txt>
            </View>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Button kind="secondary" title={t.common.cancel} onPress={() => setDraft(null)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title={t.common.save} disabled={factor === null} onPress={() => save(factor)} />
              </View>
            </View>
          </View>
        )
      ) : null}
    </View>
  );
}

function hintText(hint: Hint, v: LiftVariant, data: Data, t: Dict): string {
  if (hint.kind === 'nueva') return t.ease.first;
  const other = data.variants.find((x) => x.id === hint.other.id)!;
  if (hint.kind === 'igual') return equalText(hint.set.weightKg, v, hint.kg, other, t);
  const reps = ` × ${hint.set.reps}`;
  const text = t.ease.start(
    nameOf({ ...other, equipment: 'maquina' }, v),
    weightOf(hint.set.weightKg, other, t) + reps,
    weightOf(rounded(hint.kg, v), v, t) + reps,
  );
  return hint.rough ? `${text} ${t.ease.rough}` : text;
}

/** En la hoja de hoy, debajo de las variantes. `version` cambia al anotar. */
export function EaseHint({ variantId, version }: { variantId: string; version: number }) {
  const t = useT();
  const c = useTheme();
  const data = useEases(version);
  const v = data?.variants.find((x) => x.id === variantId);
  const hint = data && v ? hintFor(v, data) : null;
  if (!data || !v || !hint) return null;
  return (
    <Txt variant="small" style={{ color: c.textSoft, marginTop: space.sm }}>
      {hintText(hint, v, data, t)}
    </Txt>
  );
}
