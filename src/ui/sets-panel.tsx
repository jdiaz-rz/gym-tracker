// El panel para anotar en la hoja de un ejercicio: una serie a la vez en grande y, debajo, las demás de hoy.
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';

import { type SetPlace, deleteSet, toWarmup, toWorkingSet, updateSet } from '@/db/session';
import { deleteDraft, saveDraft, settleDraft } from '@/db/set-draft';
import { addWarmup, deleteWarmup, updateWarmup } from '@/db/warmup';
import { type Variant, isAssisted } from '@/domain/catalog';
import { type LoggedSet, loadText, parseLoad, proposedLoadKg, setText } from '@/domain/logging';
import { barOf, loadingText, platesFor } from '@/domain/plates';
import type { Suggestion } from '@/domain/progression';
import { formatClock } from '@/domain/rest';
import type { RepRange } from '@/domain/routine';
import {
  type DraftText,
  type SetDraft,
  followLoad,
  freeKey,
  inUnit,
  newKey,
  placeOf,
  warmKey,
} from '@/domain/set-draft';
import { type WarmupSet, warmupLoad } from '@/domain/warmup';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { FixCard } from '@/ui/fix-card';
import { HoldMenu } from '@/ui/hold-menu';
import { BarLine, usePlates } from '@/ui/plates';
import { Card, SmallButton } from '@/ui/primitives';
import { SetEntry, type SetItem, type SetValues } from '@/ui/set-entry';
import { SetLine } from '@/ui/set-line';
import { useDrops } from '@/ui/use-drops';
import { WarmupSteps, type WarmupStep } from '@/ui/warmup-steps';

type Props = {
  variants: Variant[];
  variant: Variant;
  today: LoggedSet[];
  previous: LoggedSet[];
  /** Calentamiento de hoy y el de la última vez. */
  warmups: WarmupSet[];
  lastWarmups: WarmupSet[];
  /** Series que tocan hoy, y sus repeticiones o su tiempo: en palabras («10–12 reps») y en números. */
  planned: number;
  plan: string;
  range: RepRange;
  showRir: boolean;
  /** Sugerencia que se pone ya en las series, o null para proponer lo de la vez anterior. */
  suggested: Suggestion | null;
  /** La sugerencia en palabras, para mostrarla junto al peso ya puesto. */
  suggestedText: string | null;
  /** Máximo que puso un profesional: nunca se propone más. */
  capKg: number | null;
  /** Dónde se anotan. */
  place: SetPlace;
  /** El ejercicio de la lista de hoy. */
  slotId: string;
  /** Lo escrito en este ejercicio sin guardar. */
  drafts: SetDraft[];
  onDrafts: (drafts: SetDraft[]) => void;
  /** La última serie es descendente: al guardarla se abre la bajada. */
  dropsLast: boolean;
  /** `key`: la serie que se guarda (ver `SetDraft`). `more`: sigue con una bajada, todavía no se descansa. Da su id. */
  onSave: (v: SetValues, key: string, more: boolean) => Promise<string>;
  /** Empezó a bajar el peso, y terminó de hacerlo. */
  onDropping: () => void;
  onDropped: () => void;
  onChanged: () => void;
  /** Hacer hoy otra cantidad de series. */
  onPlanned: (sets: number) => void;
  /** Se abrió otra serie desde la lista: hay que mostrar lo de arriba del panel. */
  onPick: () => void;
  /** Lo que se muestra cuando ya están todas. */
  finished: ReactNode;
};

export function SetsPanel(props: Props) {
  const { variants, variant, today, previous, warmups, lastWarmups, planned, range, showRir, suggested, capKg } = props;
  const { place, slotId, drafts, onDrafts, onSave, onChanged, onPlanned } = props;
  const { date } = place;
  const { exerciseId } = variant;
  const db = useSQLiteContext();
  const t = useT();
  const k = t.session.entry;
  /** La que se tocó en la lista; sin tocar ninguna, la que sigue. */
  const [picked, setPicked] = useState<string | null>(null);
  /** La guardada que se sostuvo: abre su menú. */
  const [menu, setMenu] = useState<SetItem | null>(null);
  // Calentamientos pedidos con los botones; mientras no se toquen, los de la última vez.
  const [asked, setAsked] = useState<number | null>(null);
  const [setup, saveSetup] = usePlates();

  const typedIn = (key: string, v: Variant) => {
    const draft = drafts.find((d) => d.key === key && d.variantId === v.id);
    return draft ? inUnit(draft, v.unit, t) : null;
  };
  /** Lo escrito se guarda aparte con cada tecla: si se sale sin guardar, sigue ahí y Hoy avisa. */
  const type = async (key: string, v: Variant, text: DraftText | null) => {
    const spot = { key, slotId, exerciseId, variantId: v.id, unit: v.unit };
    const others = drafts.filter((d) => d.key !== key);
    onDrafts(text ? [...others, { ...spot, ...text }] : others);
    await (text ? saveDraft(db, date, { ...spot, ...text }) : deleteDraft(db, date, spot));
  };
  /** Las repeticiones de una serie, o su tiempo. */
  const amount = (n: number) => (variant.timed ? formatClock(n) : String(n));
  /** Una serie guardada, en palabras. */
  const savedText = ({ initial, variant: v }: SetItem) =>
    k.noted(setText(initial.load, v.unit, initial.reps, t, v.timed));
  const savedOf = (i: SetItem) => today.find((s) => s.id === i.key);
  const variantOf = (id: string) => variants.find((v) => v.id === id) ?? variant;

  const capped = (kg: number) => loadText(capKg !== null ? Math.min(kg, capKg) : kg, variant.unit, t);
  /** Carga con que aparece la serie n (desde 0) que falta. */
  const proposed = (n: number) => {
    const kg = suggested ? suggested.weightKg : proposedLoadKg(previous, today, n, variant.id);
    return kg !== null ? capped(kg) : variant.equipment === 'peso_corporal' ? '0' : '';
  };
  const loadIn = (n: number) => parseLoad(typedIn(newKey(n), variant)?.load ?? proposed(n));
  const bar = setup ? barOf(setup, variant) : null;
  const barWeight = typeof bar === 'number' ? bar : null;
  /** Qué discos poner para esa carga, o null si no aplica. */
  const platesText = (load: number | null) =>
    setup && barWeight !== null && load
      ? loadingText(platesFor(load, barWeight, setup.plates[variant.unit]), barWeight, variant.unit, t)
      : null;
  /** Carga con que aparece el calentamiento n: una parte de la que se va a usar, y sin lastre con el propio peso. */
  const warmupIn = (n: number) => {
    if (isAssisted(variant)) return '';
    if (variant.equipment === 'peso_corporal') return '0';
    const first = today.find((s) => s.variantId === variant.id);
    const work = first ? parseLoad(loadText(first.weightKg, variant.unit, t)) : loadIn(today.length);
    if (work === null) return '';
    return String(warmupLoad(work, n, variant.increment, barWeight)).replace('.', t.common.decimal);
  };

  // Los de la última vez se proponen hasta que haya una serie; los que ya se empezaron a escribir se quedan.
  const typedWarmups = drafts.flatMap((d) => {
    const p = placeOf(d.key);
    return p && warmKey(p.position) === d.key && d.variantId === variant.id ? [p.position + 1] : [];
  });
  const shownWarmups = Math.max(warmups.length, asked ?? (today.length ? 0 : lastWarmups.length), ...typedWarmups);
  const warmupItems = Array.from({ length: shownWarmups }, (_, n): SetItem => {
    const w = warmups[n];
    const own = w ? variantOf(w.variantId) : variant;
    const key = w?.id ?? warmKey(n);
    const repsHint = lastWarmups[n]?.reps ?? range.repsMin;
    return {
      key,
      warmup: true,
      number: n + 1,
      saved: w !== undefined,
      variant: own,
      initial: {
        load: w ? loadText(w.weightKg, own.unit, t) : warmupIn(n),
        reps: amount(w?.reps ?? repsHint),
        rir: '',
      },
      repsHint,
      typed: typedIn(key, own),
    };
  });
  const setItems = Array.from({ length: Math.max(planned, today.length) }, (_, n): SetItem => {
    const s = today[n];
    const own = s ? variantOf(s.variantId) : variant;
    const key = s?.id ?? newKey(n);
    // Ya vienen puestas, para guardar con solo cambiar el peso: las de la vez anterior; si es la primera vez, las de la
    // última serie de hoy o las que tocan. Si se sube de peso, las que estima la fuerza estimada.
    const repsHint =
      (suggested?.kind === 'subir' || suggested?.kind === 'reinicio' ? suggested.expectedReps : null) ??
      previous[n]?.reps ??
      previous.at(-1)?.reps ??
      today.at(-1)?.reps ??
      range.repsMin;
    return {
      key,
      warmup: false,
      number: n + 1,
      saved: s !== undefined,
      variant: own,
      initial: s
        ? { load: loadText(s.weightKg, own.unit, t), reps: amount(s.reps), rir: s.rir === null ? '' : String(s.rir) }
        : { load: proposed(n), reps: amount(repsHint), rir: '' },
      repsHint,
      typed: typedIn(key, own),
    };
  });

  const drops = useDrops({
    today,
    variant,
    variantOf,
    barWeight,
    range,
    platesText,
    onOpen: () => {
      setPicked(null);
      props.onPick();
    },
    onStart: props.onDropping,
    onEnd: props.onDropped,
    onChanged,
  });
  const items = [...warmupItems, ...setItems];
  // Con una serie ya hecha, un calentamiento que quedó sin hacer no se pone por delante.
  const due = items.find((i) => !i.saved && (!i.warmup || today.length === 0)) ?? null;
  const active = items.find((i) => i.key === picked) ?? due;
  const total = setItems.length;
  const pendingSet = setItems.some((i) => !i.saved);

  const settled = (key: string, filled: number) => settleDraft(db, date, { key, slotId, exerciseId }, filled);
  const changed = () => {
    setPicked(null);
    onChanged();
  };
  const save = async (item: SetItem, v: SetValues) => {
    const { key } = item;
    if (item.saved) {
      await (item.warmup ? updateWarmup(db, key, v) : updateSet(db, key, v));
      await deleteDraft(db, date, { key, slotId, exerciseId });
      return changed();
    }
    if (item.warmup) {
      await addWarmup(db, { date, exerciseId, variantId: variant.id, ...v });
      await settled(key, warmups.length);
      return changed();
    }
    const saved = { key, variantId: variant.id, load: capped(v.weightKg) };
    for (const d of followLoad(drafts, saved, proposed)) await saveDraft(db, date, d);
    setPicked(null);
    const canDrop = drops.next({ variantId: variant.id, weightKg: v.weightKg }) !== null;
    const more = props.dropsLast && today.length + 1 === planned && canDrop;
    const setId = await onSave(v, key, more);
    if (more) drops.follow(setId);
  };
  const remove = async (item: SetItem) => {
    if (item.typed) await deleteDraft(db, date, { key: item.key, slotId, exerciseId });
    await (item.warmup ? deleteWarmup(db, item.key) : deleteSet(db, item.key));
    if (item.warmup) setAsked(shownWarmups - 1);
    changed();
  };
  /** De serie a calentamiento, o al revés. */
  const swap = async (item: SetItem) => {
    const w = warmups.find((x) => x.id === item.key);
    if (w) {
      await toWorkingSet(db, w, place);
      await settled(freeKey(drafts, today.length, newKey), today.length);
      setAsked(shownWarmups - 1);
    } else {
      await toWarmup(db, item.key);
      await settled(freeKey(drafts, warmups.length, warmKey), warmups.length);
    }
    changed();
  };
  const pick = (key: string) => {
    drops.close();
    setPicked(key);
    props.onPick();
  };
  /** Lo que se escogió en el menú de sostener. */
  const chosen = (run: () => void) => {
    setMenu(null);
    run();
  };
  const askWarmup = () => {
    setAsked(shownWarmups + 1);
    pick(warmKey(shownWarmups));
  };
  /** El último calentamiento propuesto se quita: los de antes conservan su puesto. */
  const dropWarmup = () => {
    type(warmKey(shownWarmups - 1), variant, null);
    setAsked(shownWarmups - 1);
    setPicked(null);
  };

  const titleOf = (i: SetItem) =>
    i.warmup ? (i.saved ? k.fixWarmup : k.warmup)(i.number) : i.saved ? k.fix(i.number) : k.setOf(i.number, total);
  const notesOf = (i: SetItem) => {
    const plates = i.saved ? null : platesText(parseLoad((i.typed ?? i.initial).load));
    const advice = !i.saved && !i.warmup && suggested && today.length === 0 ? props.suggestedText : null;
    return [
      ...(i.variant.id !== variant.id ? [{ text: i.variant.name }] : []),
      ...(plates ? [{ icon: 'plates' as const, text: plates }] : []),
      ...(advice ? [{ icon: 'suggested' as const, text: advice }] : []),
      ...(props.dropsLast && !i.saved && !i.warmup && i.number === planned ? [{ text: t.drops.lastIs }] : []),
    ];
  };

  /** Los pesos que van subiendo hasta la primera serie; nada si alguno no se sabe. */
  const steps = (): WarmupStep[] => {
    const loads = [...warmupItems, setItems[0]].map((i) => parseLoad((i.typed ?? i.initial).load));
    if (loads.some((kg) => !kg)) return [];
    return loads.map((kg, i) => ({
      load: kg!,
      text: `${String(kg).replace('.', t.common.decimal)} ${variant.unit}`,
      label: i === warmupItems.length ? t.session.row.name(1) : t.session.warmup.short(i + 1),
      kind: i === warmupItems.length ? 'serie' : warmupItems[i] === active ? 'actual' : 'calentamiento',
    }));
  };

  const entry = drops.entry ? (
    drops.entry
  ) : active ? (
    <SetEntry
      key={active.key}
      item={active}
      title={active.saved ? null : titleOf(active)}
      side={active.warmup && !active.saved ? t.session.warmup.noCount : undefined}
      range={range}
      showRir={showRir}
      note={notesOf(active)}
      onType={(text) => type(active.key, active.variant, text)}
      onSave={(v) => save(active, v)}
      onClose={active === due ? undefined : () => setPicked(null)}
      above={active.warmup && !active.saved ? <WarmupSteps steps={steps()} /> : null}>
      {active.saved ? (
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
          <SmallButton icon="trash" title={k.remove} onPress={() => remove(active)} />
          <SmallButton
            grow
            title={active.warmup ? k.toSet : k.toWarmup}
            disabled={active.typed !== null || !!savedOf(active)?.drops}
            onPress={() => swap(active)}
          />
        </View>
      ) : active.warmup ? (
        <View style={{ marginTop: space.sm }}>
          <SmallButton icon="remove" title={k.dropWarmup} onPress={dropWarmup} />
        </View>
      ) : (
        drops.button
      )}
    </SetEntry>
  ) : (
    <>
      {props.finished}
      {drops.button}
    </>
  );
  const list = (
    <>
      <View style={active?.saved && !drops.entry ? { opacity: 0.6 } : { marginTop: space.md }}>
        {items
          .filter((i) => i !== active || drops.entry)
          .map((i) => (
            <View key={i.key}>
              <SetLine
                item={i}
                plan={props.plan}
                onPress={() => pick(i.key)}
                onHold={i.saved ? () => setMenu(i) : undefined}
              />
              {drops.linesOf(savedOf(i))}
            </View>
          ))}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
        <View style={{ flex: 1 }}>
          <SmallButton
            icon="remove"
            title={k.lessSets}
            disabled={planned <= Math.max(1, today.length)}
            onPress={() => {
              setPicked(null);
              onPlanned(planned - 1);
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <SmallButton
            icon="add"
            title={k.moreSets}
            onPress={() => {
              setPicked(null);
              onPlanned(total + 1);
            }}
          />
        </View>
      </View>
      <View style={{ marginTop: space.sm }}>
        <SmallButton icon="add" title={k.addWarmup} onPress={askWarmup} />
      </View>
      {setup && pendingSet ? <BarLine setup={setup} variant={variant} onChange={saveSetup} /> : null}
      {menu ? (
        <HoldMenu
          title={menu.warmup ? k.warmup(menu.number) : t.session.row.name(menu.number)}
          note={savedText(menu)}
          onClose={() => setMenu(null)}
          actions={[
            { icon: 'edit', title: k.correct, onPress: () => chosen(() => pick(menu.key)) },
            {
              icon: 'swapDay',
              title: menu.warmup ? k.toSet : k.toWarmup,
              disabled: menu.typed !== null || !!savedOf(menu)?.drops,
              onPress: () => chosen(() => swap(menu)),
            },
            ...(!menu.warmup && drops.next(savedOf(menu)) !== null
              ? [{ icon: 'down' as const, title: t.drops.short, onPress: () => chosen(() => drops.start(menu.key)) }]
              : []),
            { icon: 'trash', title: k.remove, onPress: () => chosen(() => remove(menu)) },
          ]}
        />
      ) : null}
    </>
  );
  if (drops.entry || !active?.saved)
    return (
      <Card style={[PANEL, { paddingTop: space.lg }]}>
        {entry}
        {list}
      </Card>
    );

  // Al corregir una guardada, ella va en rojo y las demás quedan aparte, apagadas.
  return (
    <>
      <FixCard title={titleOf(active)} text={savedText(active)} onClose={() => setPicked(null)}>
        {entry}
      </FixCard>
      <Card style={[PANEL, { paddingTop: 0 }]}>{list}</Card>
    </>
  );
}

const PANEL = { marginTop: space.sm, paddingHorizontal: space.lg, paddingBottom: space.md } as const;
