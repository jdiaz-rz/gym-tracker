// Una rutina en Mis rutinas: cómo es su semana y lo que se puede hacer con ella. La activa se ve más grande y con la semana entera.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { From, RoutineSummary } from '@/db/routines';
import type { Routine } from '@/domain/routine';
import { useT } from '@/i18n';
import { FocusPanelContext, radius, space, useTheme } from '@/theme';
import { Button, Card, SmallButton, Txt } from '@/ui/primitives';
import { RoutineWeek } from '@/ui/routine-week';
import { Tile } from '@/ui/rows';

export type RoutinePanel = 'usar' | 'borrar' | null;

export function RoutineCard({
  routine: r,
  full,
  today,
  isPending,
  rotating,
  busy,
  panel,
  onPanel,
  onCopy,
  onUse,
  onDelete,
}: {
  routine: RoutineSummary;
  /** La rutina con sus ejercicios; null mientras carga. */
  full: Routine | null;
  today: string;
  /** Empieza el próximo lunes. */
  isPending: boolean;
  /** Hay un turno de rutinas andando. */
  rotating: boolean;
  busy: boolean;
  panel: RoutinePanel;
  onPanel: (panel: RoutinePanel) => void;
  onCopy: () => void;
  onUse: (from: From) => void;
  onDelete: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.routines.list;
  const count = r.mode === 'ciclo' ? r.days.length : r.days.filter((d) => d.weekday !== null).length;
  const detail = !count
    ? k.noDays
    : r.mode === 'ciclo'
      ? `${t.common.days(count)}, ${t.routines.cycle.inOrder.toLowerCase()}`
      : t.common.days(count);
  const edit = () => router.push({ pathname: '/editar-rutina/[id]', params: { id: r.id } });
  const spare = !r.active && !isPending;
  return (
    <Card style={{ padding: space.lg, paddingTop: space.lg + (r.active ? 4 : 2) }}>
      {spare ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm }}>
          <View
            style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: r.active ? c.accentBright : c.switchOff }}
          />
          <Txt variant="small">{r.active ? k.active : k.fromNextMonday}</Txt>
        </View>
      )}
      <Txt variant="heading" style={r.active ? { fontSize: 24, lineHeight: 29 } : { fontSize: 19, lineHeight: 24 }}>
        {r.name}
      </Txt>
      <Txt muted style={{ marginTop: 2 }}>
        {detail}
      </Txt>
      {full ? <RoutineWeek routine={full} today={r.active ? today : null} /> : <View style={{ height: space.lg }} />}
      {!spare ? (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Half>
            <Button title={k.edit} icon="edit" kind="filled" onPress={edit} />
          </Half>
          <Half>
            <Button title={k.copy} icon="copy" kind="filled" disabled={busy} onPress={onCopy} />
          </Half>
        </View>
      ) : panel === null ? (
        <View style={{ gap: space.sm }}>
          <Button title={k.use} icon="check" kind="light" onPress={() => onPanel('usar')} />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Tile compact icon="edit" title={k.edit} onPress={edit} />
            <Tile compact icon="copy" title={k.copy} disabled={busy} onPress={onCopy} />
            <Tile compact icon="trash" title={k.delete} onPress={() => onPanel('borrar')} />
          </View>
        </View>
      ) : panel === 'usar' ? (
        <Ask title={k.when} note={k.whenNote}>
          {rotating ? (
            <Txt variant="small" style={{ color: c.warning }}>
              {t.routines.rotation.stopsRotation}
            </Txt>
          ) : null}
          <Button title={k.nextMonday} disabled={busy} onPress={() => onUse('proximo_lunes')} />
          <Button title={k.fromToday} kind="secondary" disabled={busy} onPress={() => onUse('esta_semana')} />
          <View style={{ flexDirection: 'row' }}>
            <SmallButton title={t.common.cancel} onPress={() => onPanel(null)} />
          </View>
        </Ask>
      ) : (
        <Ask title={k.confirmDelete} note={k.deleteNote}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Half>
              <SmallButton title={t.common.cancel} onPress={() => onPanel(null)} />
            </Half>
            <Half>
              <SmallButton title={k.delete} accent disabled={busy} onPress={onDelete} />
            </Half>
          </View>
        </Ask>
      )}
    </Card>
  );
}

const Half = ({ children }: { children: React.ReactNode }) => <View style={{ flex: 1 }}>{children}</View>;

/** Una pregunta dentro de la tarjeta, en el lugar de sus botones. */
function Ask({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ padding: space.lg, borderRadius: radius.md, backgroundColor: c.panel, gap: space.sm }}>
      <Txt style={{ fontWeight: '600' }}>{title}</Txt>
      <Txt variant="small" muted style={{ marginBottom: space.xs }}>
        {note}
      </Txt>
      <FocusPanelContext value={true}>{children}</FocusPanelContext>
    </View>
  );
}
