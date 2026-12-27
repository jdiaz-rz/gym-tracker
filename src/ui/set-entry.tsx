// La serie que se está anotando (o corrigiendo) en grande: carga y repeticiones con − y +, y Guardar.
import { type ReactNode, useState } from 'react';
import { type KeyboardTypeOptions, Pressable, TextInput, View } from 'react-native';

import { type Variant, isAssisted } from '@/domain/catalog';
import { parseCount, parseLoad, stepText } from '@/domain/logging';
import type { RepRange } from '@/domain/routine';
import { type DraftText, draftValues } from '@/domain/set-draft';
import { stepHold } from '@/domain/timed';
import { formatClock } from '@/domain/rest';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { HoldTimer } from '@/ui/hold-timer';
import { Icon, type IconName } from '@/ui/icon';
import { Button, IconButton, Segments, Txt, withTypeface } from '@/ui/primitives';
import { useRestTimer } from '@/ui/rest-timer';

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
  const h = t.session.hold;
  const rest = useRestTimer();
  /** Cuándo arrancó el cronómetro; null si no está contando. */
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [counted, setCounted] = useState(false);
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

  const start = () => {
    // Ya empezó la serie: el descanso que quede corriendo sobra.
    rest.stop();
    setStartedAt(Date.now());
  };
  /** Con el tiempo sin contar todavía, lo primero es Empezar; con él puesto, Guardar. */
  const mustTime = timed && !saved && !counted && reps === initial.reps;

  const { sheet } = t.session;
  const loadLabel = isAssisted(variant)
    ? sheet.loadHelp
    : variant.equipment === 'peso_corporal'
      ? sheet.loadAdded
      : sheet.load;
  const what = timed ? (warmup ? h.warmupTimeWhat : h.timeWhat)(number) : r.repsWhat(number);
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
      {startedAt !== null ? (
        <HoldTimer
          startedAt={startedAt}
          range={range}
          onCancel={() => setStartedAt(null)}
          onStop={(sec) => {
            setStartedAt(null);
            setCounted(true);
            type({ reps: formatClock(sec) });
          }}
        />
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 20 }}>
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
            <BigNumber
              label={timed ? h.time : t.session.sheet.reps}
              a11y={timed ? (warmup ? h.warmupTimeOf : h.timeOf)(number) : r.reps(number)}
              value={reps}
              placeholder={hint}
              keyboardType={timed ? 'decimal-pad' : 'number-pad'}
              onChange={(text) => type({ reps: text })}
              onSubmit={save}
              down={r.down(what)}
              up={r.up(what)}
              onStep={(sign) => type({ reps: (timed ? stepHold : stepReps)(reps, repsHint, sign) })}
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
          {lines.length ? (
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
          ) : null}
          {timed && !saved ? (
            <View style={{ marginTop: space.lg }}>
              <Button
                icon="play"
                kind={mustTime ? 'primary' : 'secondary'}
                title={mustTime ? h.start : h.again}
                onPress={start}
              />
            </View>
          ) : null}
          <View style={{ marginTop: timed && !saved ? space.sm : space.lg }}>
            <Button
              icon="check"
              kind={mustTime ? 'secondary' : 'primary'}
              title={saveTitle ?? (saved ? k.saveChanges : warmup ? k.saveWarmup : k.save(number))}
              accessibilityLabel={saveTitle ?? (saved ? r.saveChanges(number) : r.save(number))}
              disabled={!canSave}
              onPress={save}
            />
          </View>
          {children}
        </>
      )}
    </View>
  );
}

/** Con el campo vacío, el primer toque de − o + pone lo de siempre; después sube o baja de a una. */
function stepReps(text: string, hint: number, sign: number): string {
  const now = parseCount(text, 1);
  return String(now === null ? hint : Math.max(1, now + sign));
}

function BigNumber({
  label,
  a11y,
  value,
  placeholder,
  keyboardType,
  onChange,
  onSubmit,
  up,
  down,
  onStep,
}: {
  label: string;
  a11y: string;
  value: string;
  placeholder: string;
  keyboardType: KeyboardTypeOptions;
  onChange: (text: string) => void;
  onSubmit?: () => void;
  up: string;
  down: string;
  onStep: (sign: 1 | -1) => void;
}) {
  const c = useTheme();
  const button = (icon: 'remove' | 'add', name: string, sign: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={() => onStep(sign)}
      style={({ pressed }) => ({
        flex: 1,
        height: 50,
        borderRadius: radius.sm + 2,
        backgroundColor: pressed ? c.border : c.control,
        alignItems: 'center',
        justifyContent: 'center',
      })}>
      <Icon name={icon} size={24} mono />
    </Pressable>
  );
  // Un peso con decimales ("102,5") no cabe al tamaño de los demás.
  const fontSize = value.length > 5 ? 36 : value.length > 4 ? 44 : 54;
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Txt variant="small" muted>
        {label}
      </Txt>
      <TextInput
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={c.tone('#4A4A4A')}
        accessibilityLabel={a11y}
        selectTextOnFocus
        style={withTypeface(
          {
            height: 70,
            marginBottom: space.sm,
            padding: 0,
            color: c.tone('#FFFFFF'),
            fontSize,
            letterSpacing: -0.02 * fontSize,
          },
          600,
          118,
        )}
      />
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {button('remove', down, -1)}
        {button('add', up, 1)}
      </View>
    </View>
  );
}
