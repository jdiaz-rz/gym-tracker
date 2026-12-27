// La variante que se está viendo en la ficha de un ejercicio, en tres paneles: su historial y cuánto cuesta el peso en
// ella, su dibujo con la foto, y sus datos.
import { Pressable, View } from 'react-native';

import { EQUIPMENT, type Variant, isAssisted, isMachine } from '@/domain/catalog';
import { summarizeWithDrops } from '@/domain/drops';
import { shortDate } from '@/domain/logging';
import { type HistSet, ruleFor, sessionsOf } from '@/domain/records';
import { useT } from '@/i18n';
import { space, touch, useTheme } from '@/theme';
import { Icon } from '@/ui/icon';
import { EaseSection } from '@/ui/machine-ease';
import { MachinePanel } from '@/ui/machine-panel';
import { Card, IconButton, Txt } from '@/ui/primitives';
import { TrendLine } from '@/ui/trend-line';
import { VariantData, type VariantEdits } from '@/ui/variant-data';

export function VariantCard({
  variant: v,
  sets,
  onProgress,
  onRename,
  onMakeDefault,
  version,
  ...edits
}: VariantEdits & {
  variant: Variant;
  sets: HistSet[];
  /** Abre la página de Progreso. */
  onProgress: () => void;
  onRename: () => void;
  onMakeDefault: () => void;
  /** Cambia cada vez que se vuelve a leer el ejercicio. */
  version: number;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.catalog.sheet;
  const equipment = t.labels.equipment[v.equipment];
  const known = v.name === EQUIPMENT[v.equipment] || v.name === equipment;
  return (
    <View style={{ gap: space.sm }}>
      <Card style={{ padding: space.lg, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: -space.md }}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 19, lineHeight: 24, fontWeight: '600' }}>{v.name}</Txt>
            <Txt variant="small" muted>
              {[v.isDefault ? k.isDefault : k.other, known ? null : equipment.toLowerCase()].filter(Boolean).join(', ')}
            </Txt>
          </View>
          <IconButton icon="edit" label={t.catalog.rename.variantA11y} onPress={onRename} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={v.isDefault ? k.defaultVariant : k.makeDefault}
            onPress={onMakeDefault}
            disabled={v.isDefault}
            style={{ width: touch, height: touch, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="star" mono={!v.isDefault} color={v.isDefault ? c.text : c.textFaint} />
          </Pressable>
        </View>

        <LastTime variant={v} sets={sets} onPress={onProgress} />

        {isMachine(v.equipment) && !isAssisted(v) ? <EaseSection variantId={v.id} version={version} /> : null}
      </Card>
      <MachinePanel variant={v} />
      <VariantData variant={v} startOpen={sets.length === 0} {...edits} />
    </View>
  );
}

/** La última vez y cómo va subiendo; al tocarla se abre Progreso. */
function LastTime({ variant, sets, onPress }: { variant: Variant; sets: HistSet[]; onPress: () => void }) {
  const c = useTheme();
  const t = useT();
  const sessions = sessionsOf(sets, ruleFor(variant, variant.exerciseId, []));
  const last = sessions.at(-1);
  if (!last) {
    return (
      <Txt variant="small" muted>
        {t.catalog.sheet.noSets}
      </Txt>
    );
  }
  // Sin carga en ninguna serie, lo que mejora son las repeticiones (o los segundos).
  const loaded = isAssisted(variant) || sets.some((s) => s.weightKg > 0);
  const line = sessions.map((s) => (loaded ? s.workingKg : Math.max(...s.sets.map((x) => x.reps))));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t.progress.exercise.openProgress}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: space.md,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: c.surfaceRaised,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.7 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Txt variant="small" muted>
          {t.catalog.sheet.last}, {shortDate(last.date, t)}
        </Txt>
        <Txt variant="subheading">{summarizeWithDrops(last.sets, variant.unit, t, variant.timed)}</Txt>
      </View>
      {line.length > 1 ? <TrendLine values={line} /> : null}
      <Icon name="forward" size={20} color={c.textMuted} />
    </Pressable>
  );
}
