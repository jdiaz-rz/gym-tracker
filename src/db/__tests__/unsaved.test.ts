/// <reference types="node" />
import { type SetDraft, followLoad, newKey } from '@/domain/set-draft';

import { exportData } from '../backup';
import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { addSet, getSetsForDate, loadLogState } from '../session';
import { deleteDraft, listDrafts, saveDraft, settleDraft } from '../set-draft';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadUnsaved, saveUnsaved } from '../unsaved';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const HOY = '2026-12-22';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const day = (await getActiveRoutine(db))!.days[0];
  const ex = day.exercises[0];
  const draft = (key: string, change: Partial<SetDraft> = {}): SetDraft => ({
    key,
    slotId: ex.id,
    exerciseId: 'press-banca',
    variantId: 'press-banca.barra',
    unit: 'kg',
    load: '60',
    reps: '8',
    rir: '',
    ...change,
  });
  const write = (key: string, change?: Partial<SetDraft>) => saveDraft(db, HOY, draft(key, change));
  const log = (reps: number, variantId = 'press-banca.barra') =>
    addSet(db, {
      date: HOY,
      routineDayId: day.id,
      scheduledExerciseId: ex.id,
      exerciseId: 'press-banca',
      variantId,
      weightKg: 60,
      reps,
      rir: null,
    });
  const warned = async () => ((await loadUnsaved(db, day, HOY))[ex.id] ?? []).map((u) => [u.number, u.values?.reps]);
  const saved = async () => (await getSetsForDate(db, HOY)).map((s) => [s.weightKg, s.reps]);
  const save = () => saveUnsaved(db, day, ex.id, HOY, false);
  return { db, day, ex, draft, write, log, warned, saved, save };
}

describe('series escritas sin guardar', () => {
  it('avisa también si le faltan las repeticiones, pero no si quedó todo vacío', async () => {
    const { write, warned } = await setup();
    await write(newKey(0), { load: '', reps: '' });
    expect(await warned()).toEqual([]);
    await write(newKey(0), { reps: '' });
    expect(await warned()).toEqual([[1, undefined]]);
    await write(newKey(0));
    expect(await warned()).toEqual([[1, 8]]);
  });

  it('no cuenta como hecha hasta guardarla; al guardarla desaparece el aviso', async () => {
    const { log, write, warned, saved, save } = await setup();
    await log(10);
    await write(newKey(1), { load: '62,5', rir: '2' });
    expect(await saved()).toEqual([[60, 10]]);
    await save();
    expect(await saved()).toEqual([
      [60, 10],
      [62.5, 8],
    ]);
    expect(await warned()).toEqual([]);
  });

  it('tocar Guardar dos veces seguidas no la anota dos veces', async () => {
    const { write, saved, save } = await setup();
    await write(newKey(0));
    await save();
    await save();
    expect(await saved()).toEqual([[60, 8]]);
  });

  it('guarda varias en orden y corrige la que ya estaba guardada', async () => {
    const { log, write, warned, saved, save } = await setup();
    const id = await log(10);
    await write(newKey(2), { reps: '6' });
    await write(newKey(1), { reps: '7' });
    await write(id, { reps: '9' });
    expect(await warned()).toEqual([
      [1, 9],
      [2, 7],
      [3, 6],
    ]);
    await save();
    expect((await saved()).map(([, reps]) => reps)).toEqual([9, 7, 6]);
    expect(await warned()).toEqual([]);
  });

  it('sin peso avisa, pero no se puede guardar', async () => {
    const { write, warned, saved, save } = await setup();
    await write(newKey(0), { load: '' });
    expect(await warned()).toEqual([[1, undefined]]);
    await save();
    expect(await saved()).toEqual([]);
    expect(await warned()).toHaveLength(1);
  });

  it('guardar la serie 3 antes que la 1 conserva lo escrito en las otras', async () => {
    const { db, ex, write, log } = await setup();
    await write(newKey(0), { reps: '10' });
    await write(newKey(1), { reps: '9' });
    await write(newKey(2), { reps: '8' });
    await log(8);
    await settleDraft(db, HOY, { key: newKey(2), slotId: ex.id, exerciseId: 'press-banca' }, 0);
    const left = (await listDrafts(db, HOY)).map((d) => [d.key, d.reps]).sort();
    expect(left).toEqual([
      [newKey(1), '10'],
      [newKey(2), '9'],
    ]);
  });

  it('al guardar una serie, las otras siguen su peso solo si no se les cambió', async () => {
    const { draft } = await setup();
    const drafts = [
      draft(newKey(0), { load: '20' }),
      draft(newKey(1), { load: '0' }),
      draft(newKey(2), { load: '22,5' }),
      draft(newKey(3), { load: '0', variantId: 'press-banca.mancuernas' }),
      draft('ya-guardada', { load: '0' }),
    ];
    const saved = { key: newKey(0), variantId: 'press-banca.barra', load: '20' };
    expect(followLoad(drafts, saved, () => '0').map((d) => [d.key, d.load])).toEqual([[newKey(1), '20']]);
  });

  it('la hoja abre con lo escrito y en la variante en que se escribió', async () => {
    const { db, ex, log, write } = await setup();
    await log(10);
    await write(newKey(1), { variantId: 'press-banca.mancuernas', load: '20' });
    const state = await loadLogState(db, ex, HOY, {});
    expect(state?.variant.id).toBe('press-banca.mancuernas');
    expect(state?.drafts.map((d) => [d.load, d.reps])).toEqual([['20', '8']]);
  });

  it('no avisa de lo que quedó en otra variante si ese puesto ya se hizo', async () => {
    const { db, ex, log, write, warned } = await setup();
    await write(newKey(0), { variantId: 'press-banca.mancuernas' });
    await log(10);
    expect(await warned()).toEqual([]);
    expect((await loadLogState(db, ex, HOY, {}))?.variant.id).toBe('press-banca.barra');
  });

  it('si la variante pasa a libras, muestra la misma carga en libras', async () => {
    const { db, write, saved, save } = await setup();
    await write(newKey(0));
    await db.runAsync(`UPDATE variant SET unit = 'lb' WHERE id = 'press-banca.barra'`);
    expect((await listDrafts(db, HOY))[0]).toMatchObject({ unit: 'lb', load: '132,3' });
    await save();
    expect((await saved())[0][0]).toBeCloseTo(60, 1);
  });

  it('al salir enseguida se lee lo último que se escribió', async () => {
    const { db, draft, warned } = await setup();
    void saveDraft(db, HOY, draft(newKey(0), { reps: '1' }));
    void saveDraft(db, HOY, draft(newKey(0), { reps: '12' }));
    expect(await warned()).toEqual([[1, 12]]);
    void deleteDraft(db, HOY, draft(newKey(0)));
    expect(await warned()).toEqual([]);
  });

  it('al día siguiente se borra', async () => {
    const { db, day, write } = await setup();
    await write(newKey(0));
    expect(await loadUnsaved(db, day, '2026-12-23')).toEqual({});
    expect(await listDrafts(db, HOY)).toEqual([]);
  });

  it('no entra en la copia de seguridad', async () => {
    const { db, write } = await setup();
    await write(newKey(0));
    expect(Object.keys((await exportData(db, `${HOY}T10:00:00Z`)).tables)).not.toContain('set_draft');
  });
});
