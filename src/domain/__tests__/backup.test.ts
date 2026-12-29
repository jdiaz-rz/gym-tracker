import { backupFileName, backupSummary, parseBackup, shouldRemind } from '../backup';
import { es } from '@/i18n/es';

const valid = {
  format: 'gym-copia',
  version: 1,
  schemaVersion: 9,
  exportedAt: '2026-12-20T15:00:00.000Z',
  tables: {
    exercise: [{ id: 'press-banca' }],
    session: [{ date: '2026-12-14' }, { date: '2026-11-30' }],
    exercise_set: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    goal: [{ id: 'g' }],
  },
};

describe('archivo de copia', () => {
  it('acepta una copia válida y resume lo que trae', () => {
    const r = parseBackup(JSON.stringify(valid), 9, es);
    expect(r.ok).toBe(true);
    if (r.ok)
      expect(backupSummary(r.backup)).toEqual({
        sets: 3,
        sessions: 2,
        goals: 1,
        photos: 0,
        outings: 0,
        measures: 0,
        lastSession: '2026-12-14',
      });
    expect(backupFileName('2026-12-20')).toBe('fortka-copia-2026-12-20.json');
  });

  it('rechaza archivos que no son copias, dañados o de una versión más nueva', () => {
    expect(parseBackup('hola', 9, es)).toMatchObject({ ok: false });
    expect(parseBackup(JSON.stringify({ format: 'otra' }), 9, es)).toMatchObject({ ok: false });
    expect(parseBackup(JSON.stringify({ ...valid, schemaVersion: 10 }), 9, es)).toMatchObject({
      ok: false,
      error: expect.stringContaining('más nueva'),
    });
    expect(parseBackup(JSON.stringify({ ...valid, tables: { ...valid.tables, otra: [] } }), 9, es)).toMatchObject({
      ok: false,
    });
    expect(parseBackup(JSON.stringify({ ...valid, tables: { ...valid.tables, exercise: [] } }), 9, es)).toMatchObject({
      ok: false,
    });
  });
});

describe('aviso de copia', () => {
  const base = { today: '2026-12-20', lastBackup: null, firstSet: '2026-12-01', newSets: true, snoozedUntil: null };
  it('avisa a los 14 días con series nuevas', () => {
    expect(shouldRemind(base)).toBe(true);
    expect(shouldRemind({ ...base, firstSet: '2026-12-10' })).toBe(false);
    expect(shouldRemind({ ...base, lastBackup: '2026-12-06' })).toBe(true);
    expect(shouldRemind({ ...base, lastBackup: '2026-12-07' })).toBe(false);
    expect(shouldRemind({ ...base, newSets: false })).toBe(false);
    expect(shouldRemind({ ...base, firstSet: null })).toBe(false);
  });
  it('"Ahora no" lo calla hasta la fecha', () => {
    expect(shouldRemind({ ...base, snoozedUntil: '2026-12-23' })).toBe(false);
    expect(shouldRemind({ ...base, snoozedUntil: '2026-12-20' })).toBe(true);
  });
});
