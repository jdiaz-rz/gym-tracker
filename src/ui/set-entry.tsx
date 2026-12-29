// La serie que se está anotando (o corrigiendo) en grande: carga y repeticiones con − y +, y Guardar.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { type Variant, isAssisted } from '@/domain/catalog';
import { parseCount, parseLoad, stepText } from '@/domain/logging';
import type { RepRange } from '@/domain/routine';
import { type DraftText, draftValues } from '@/domain/set-draft';
import { formatClock } from '@/domain/rest';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { BigNumber } from '@/ui/big-number';
import { Icon, type IconName } from '@/ui/icon';
import { Button, IconButton, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';
import { TimedEntry } from '@/ui/timed-entry';

export type SetValues = { weightKg: number; reps: number; rir: number | null };

/** Una fila de hoy: serie o calentamiento, guardada o por hacer. */
export type SetItem = {
  /** Id de la guardada o, si falta, su puesto (ver `SetDraft`). */
  key: string;
  warmup: boolean;
  /** Desde 1. */
  number: number;
  saved: boolean;
  variant: Variant;
  /** Lo que muestran los campos mientras no se escriba nada. */
  initial: DraftText;
  /** Repeticiones que se ponen de entrada; si se borra el campo, quedan en gris y son las que se guardan. */
  repsHint: number;
  /** Lo escrito sin guardar, o null. */
  typed: DraftText | null;
};

const RIR = ['0', '1', '2', '3', '4'];

export function SetEntry({
  exercise = '',
  item,
  title,
  saveTitle,
  side,
  range,
  showRir,
  note,
  onType,
  onSave,
  onClose,
  above,
  children,
}: {
  /** Para la pantalla del cronómetro, si se mide por tiempo. */
  exercise?: string;
  item: SetItem;
  /** null: ya lo dice el encabezado de afuera. */
  title: string | null;
  /** Lo que dice el botón de guardar; sin esto, «Guardar serie n». */
  saveTitle?: string;
  /** Al lado del título. */
  side?: string;
  /** Lo que toca hoy: por tiempo, hasta dónde cuenta el cronómetro. */
  range: RepRange;
  showRir: boolean;
  /** Discos por lado, peso sugerido u otra variante: una línea por cada una. */
  note: { icon?: IconName; text: string }[];
  onType: (text: DraftText | null) => void;
  onSave: (v: SetValues) => void;
  /** Volver a la serie que toca; sin esto, ya es ella. */
  onClose?: () => void;
  /** Entre el título y los números. */
  above?: ReactNode;
  /** Botones extra debajo de Guardar. */
  children?: ReactNode;
}) {
  const t = useT();
  const k = t.session.entry;
  const { warmup, number, saved, variant, initial, typed, repsHint } = item;
  const timed = variant.timed === true;
  const hint = timed ? formatClock(repsHint) : String(repsHint);
  const { unit } = variant;
  const r = warmup ? t.session.warmup.row : t.session.row;
  const { load, reps, rir } = typed ?? initial;
  const type = (change: Partial<DraftText>) => {
    const next = { load, reps, rir, ...change };
    const same = next.load === initial.load && next.reps === initial.reps && next.rir === initial.rir;
    onType(same ? null : next);
  };
  const values = draftValues({ load, reps: reps.trim() || hint, rir, unit }, timed);
  const canSave = values !== null && (!saved || typed !== null);
  const save = () => {
    if (canSave) onSave(values);
  };

  const { sheet } = t.session;
  const loadLabel = isAssisted(variant)
    ? sheet.loadHelp
    : variant.equipment === 'peso_corporal'
      ? sheet.loadAdded
      : sheet.load;
  const what = r.repsWhat(number);
  const loadValue = parseLoad(load);
  const decimal = (n: number) => String(Math.round(n * 10) / 10).replace('.', t.common.decimal);
  const step = `${String(variant.increment).replace('.', t.common.decimal)} ${unit}`;
  const { maxLoad } = variant;
  const overMax = maxLoad !== null && loadValue !== null && loadValue >= maxLoad;
  const lines = [
    ...(variant.dumbbellPair && loadValue ? [{ text: r.total(`${decimal(loadValue * 2)} ${unit}`) }] : []),
    ...(overMax ? [{ text: loadValue === maxLoad ? k.atMax : k.overMax(`${decimal(maxLoad)} ${unit}`) }] : []),
    ...note,
  ] as typeof note;
  const asked = parseCount(rir, 0);
  const rirs = asked !== null && !RIR.includes(String(asked)) ? [...RIR, String(asked)] : RIR;

  const weight = (
    <BigNumber
      label={loadLabel(unit)}
      a11y={r.load(number, unit)}
      value={load}
      placeholder="0"
      keyboardType="decimal-pad"
      onChange={(text) => type({ load: text })}
      down={r.down(r.loadWhat(number, step))}
      up={r.up(r.loadWhat(number, step))}
      onStep={(sign) => type({ load: stepText(load, null, sign * variant.increment, 0, t, maxLoad) })}
    />
  );
  const notes = (
    <View style={{ marginTop: space.md, gap: space.xs }}>
      {lines.map((l) => (
        <View key={l.text} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {l.icon ? <Icon name={l.icon} size={20} /> : null}
          <Txt variant="small" muted style={{ flex: 1 }}>
            {l.text}
          </Txt>
        </View>
      ))}
    </View>
  );
  const saveButton = (
    <Button
      icon="check"
      title={saveTitle ?? (saved ? k.saveChanges : warmup ? k.saveWarmup : k.save(number))}
      accessibilityLabel={saveTitle ?? (saved ? r.saveChanges(number) : r.save(number))}
      disabled={!canSave}
      onPress={save}
    />
  );

  return (
    <View>
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36, marginBottom: space.xs }}>
          <Txt accessibilityRole="header" variant="subheading" style={{ flex: 1 }}>
            {title}
          </Txt>
          {side && !onClose ? (
            <Txt variant="small" muted>
              {side}
            </Txt>
          ) : null}
          {onClose ? <IconButton icon="close" label={k.close} onPress={onClose} /> : null}
        </View>
      ) : null}
      {above}
      {timed ? (
        <TimedEntry
          exercise={exercise}
          title={title ?? (warmup ? k.warmup(number) : t.session.row.name(number))}
          item={item}
          range={range}
          time={reps}
          onTime={(text) => type({ reps: text })}
          onSubmit={save}
          loaded={variant.equipment !== 'peso_corporal' || !!loadValue}
          load={weight}
          note={lines.length ? notes : null}
          save={saveButton}
        />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 20 }}>
            {weight}
            <BigNumber
              label={t.session.sheet.reps}
              a11y={r.reps(number)}
              value={reps}
              placeholder={hint}
              keyboardType="number-pad"
              onChange={(text) => type({ reps: text })}
              onSubmit={save}
              down={r.down(what)}
              up={r.up(what)}
              onStep={(sign) => type({ reps: stepReps(reps, repsHint, sign) })}
            />
          </View>
          {showRir && !warmup ? (
            <View style={{ marginTop: space.lg, gap: space.sm }}>
              <Txt variant="label" muted>
                {k.reserve}
              </Txt>
              <Segments
                options={rirs.map((n) => ({ value: n, label: n }))}
                value={asked === null ? null : String(asked)}
                onChange={(n) => type({ rir: n === String(asked) ? '' : n })}
              />
            </View>
          ) : null}
          {lines.length ? notes : null}
          <View style={{ marginTop: space.lg }}>{saveButton}</View>
        </>
      )}
      {children}
    </View>
  );
}

/** Con el campo vacío, el primer toque de − o + pone lo de siempre; después sube o baja de a una. */
function stepReps(text: string, hint: number, sign: number): string {
  const now = parseCount(text, 1);
  return String(now === null ? hint : Math.max(1, now + sign));
}
