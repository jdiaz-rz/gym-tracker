/// <reference types="node" />
import { weekOutings } from '@/domain/outing-plan';

import { exportData, importData } from '../backup';
import { migrate } from '../migrations';
import {
  addApart,
  answerAdvice,
  changeThisWeek,
  getAdviceState,
  getApart,
  getOutingPlan,
  getPlanChanges,
  removePlanned,
  replacePlan,
  savePlanned,
  skipThisWeek,
} from '../outing-plan';
import { openTestDatabase } from '../testing/node-sqlite';

// Jueves.
const TODAY = '2026-12-24';
const NEXT = '2026-12-31';
const five = { kind: 'suave', distanceM: 5000, durationSec: null } as const;
const forty = { kind: 'rapida', distanceM: null, durationSec: 2400 } as const;

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

describe('plan de salidas', () => {
  it('cada deporte tiene el suyo, con una salida por día', async () => {
    const db = await fresh();
    await savePlanned(db, 'running', 4, five, TODAY);
    await savePlanned(db, 'running', 2, five, TODAY);
    await savePlanned(db, 'running', 2, forty, NEXT);
    expect(await getOutingPlan(db, 'running')).toEqual([
      { weekday: 2, ...forty, since: TODAY },
      { weekday: 4, ...five, since: TODAY },
    ]);
    expect(await getOutingPlan(db, 'ciclismo')).toEqual([]);
  });

  it('los cambios son solo de esa semana y se van sumando', async () => {
    const db = await fresh();
    await savePlanned(db, 'running', 4, five, TODAY);
    await changeThisWeek(db, 'running', 4, TODAY, { date: '2026-12-26' });
    await changeThisWeek(db, 'running', 4, TODAY, { values: forty });
    expect(await getPlanChanges(db, 'running', TODAY)).toEqual([
      { weekday: 4, date: '2026-12-26', skipped: false, values: forty },
    ]);
    expect(await getPlanChanges(db, 'running', NEXT)).toEqual([]);
    expect(await getOutingPlan(db, 'running')).toMatchObject([five]);
  });

  it('editar el plan manda sobre lo cambiado esta semana, pero respeta a qué día se movió', async () => {
    const db = await fresh();
    await savePlanned(db, 'running', 4, five, TODAY);
    await changeThisWeek(db, 'running', 4, TODAY, { date: '2026-12-26', values: forty });
    await savePlanned(db, 'running', 4, { ...five, distanceM: 6000 }, TODAY);
    expect(await getPlanChanges(db, 'running', TODAY)).toMatchObject([{ date: '2026-12-26', values: null }]);
  });

  it('planear un día al que se había movido otra no deja dos juntas', async () => {
    const db = await fresh();
    await savePlanned(db, 'running', 4, five, TODAY);
    await changeThisWeek(db, 'running', 4, TODAY, { date: '2026-12-26' });
    await savePlanned(db, 'running', 6, five, TODAY);
    const week = weekOutings(await getOutingPlan(db, 'running'), await getPlanChanges(db, 'running', TODAY), [], TODAY);
    expect(week.map((w) => w.date)).toEqual([TODAY, '2026-12-26']);
  });

  it('salta varias y las recupera; quitar un día se lleva sus cambios', async () => {
    const db = await fresh();
    for (const d of [4, 6] as const) await savePlanned(db, 'running', d, five, TODAY);
    await skipThisWeek(db, 'running', [4, 6], TODAY, true);
    expect((await getPlanChanges(db, 'running', TODAY)).map((x) => x.skipped)).toEqual([true, true]);
    await skipThisWeek(db, 'running', [4], TODAY, false);
    await removePlanned(db, 'running', 6);
    expect(await getPlanChanges(db, 'running', TODAY)).toMatchObject([{ weekday: 4, skipped: false }]);
  });

  it('recuerda las salidas aparte solo esa semana', async () => {
    const db = await fresh();
    await addApart(db, 'running', 'a', TODAY);
    await addApart(db, 'running', 'b', TODAY);
    expect(await getApart(db, 'running', TODAY)).toEqual(['a', 'b']);
    expect(await getApart(db, 'running', NEXT)).toEqual([]);
    expect(await getApart(db, 'ciclismo', TODAY)).toEqual([]);
  });

  it('va en la copia de seguridad', async () => {
    const db = await fresh();
    await savePlanned(db, 'ciclismo', 7, forty, TODAY);
    await changeThisWeek(db, 'ciclismo', 7, TODAY, { skipped: true });
    const copy = await exportData(db, '2026-12-24T10:00:00Z');
    const other = await fresh();
    await importData(other, copy, '2026-12-24T11:00:00Z');
    expect(await getOutingPlan(other, 'ciclismo')).toMatchObject([forty]);
    expect(await getPlanChanges(other, 'ciclismo', TODAY)).toMatchObject([{ weekday: 7, skipped: true }]);
  });
});

describe('sugerencias del plan', () => {
  const up = { kind: 'subir', days: [{ weekday: 4, from: five, to: { ...five, distanceM: 5500 } }] } as const;
  const advice = (kind: 'subir' | 'suave' | 'volver') => ({ kind, days: [...up.days] });

  it('subir cambia el plan; suave, solo la semana; decir que no, nada', async () => {
    const db = await fresh();
    await savePlanned(db, 'running', 4, five, TODAY);
    await answerAdvice(db, 'running', advice('subir'), false, null, TODAY);
    expect(await getOutingPlan(db, 'running')).toMatchObject([five]);
    await answerAdvice(db, 'running', advice('suave'), true, null, TODAY);
    expect(await getOutingPlan(db, 'running')).toMatchObject([five]);
    expect(await getPlanChanges(db, 'running', TODAY)).toMatchObject([{ values: { distanceM: 5500 } }]);
    await answerAdvice(db, 'running', advice('subir'), true, null, TODAY);
    expect(await getOutingPlan(db, 'running')).toMatchObject([{ distanceM: 5500, since: TODAY }]);
  });

  it('recuerda qué se respondió', async () => {
    const db = await fresh();
    expect(await getAdviceState(db, 'running')).toEqual({ week: null, soft: null, back: null });
    await answerAdvice(db, 'running', advice('volver'), false, '2026-12-05', TODAY);
    await answerAdvice(db, 'running', advice('subir'), false, '2026-12-05', NEXT);
    expect(await getAdviceState(db, 'running')).toEqual({ week: '2026-12-28', soft: '2026-12-21', back: '2026-12-05' });
  });

  it('usar un plan propuesto reemplaza el que había', async () => {
    const db = await fresh();
    await savePlanned(db, 'running', 4, five, TODAY);
    await savePlanned(db, 'ciclismo', 1, five, TODAY);
    await replacePlan(db, 'running', [{ weekday: 2, ...forty }], NEXT);
    expect(await getOutingPlan(db, 'running')).toEqual([{ weekday: 2, ...forty, since: NEXT }]);
    expect(await getOutingPlan(db, 'ciclismo')).toHaveLength(1);
  });
});
