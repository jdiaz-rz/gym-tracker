/// <reference types="node" />
import { parseRoutineText } from '@/domain/routine-text';

import { addExercise } from '../catalog';
import { migrate } from '../migrations';
import { getRoutine } from '../routine';
import { createFromText, matchExercises } from '../routine-text';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TEXT = `RUTINA: Probada
DÍA: Lunes | Pecho
Press de banca | 4 | 6-8 | 1-2 en reserva | 2-3 min
Lat pulldown | 3 | 8-10 | al fallo | 90 s
Aperturas en máquina | 3 | 12-15 | al fallo | 1-1.5 min
+ Elevaciones laterales | 3 | 12-15 | al fallo | 1-1.5 min
Press inclinado con mancuernas | 3 | 8-10 | 1-2 en reserva | 2 min
Máquina rara | 3 | 10 | al fallo | 1 min
DÍA: Jueves | Pierna
Sentadilla | 4 | 6-8 | 1-2 en reserva | 3 min`;

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

describe('crear una rutina desde el texto de una IA', () => {
  it('reconoce los ejercicios del catálogo en español o inglés', async () => {
    const db = await setup();
    const parsed = parseRoutineText(TEXT);
    const chosen = await matchExercises(db, parsed);
    const ids = parsed.days[0].exercises.map((e) => chosen[e.line]?.id ?? null);
    expect(ids).toEqual(['press-banca', 'jalon-pecho', 'peck-deck', 'elevaciones-laterales', 'press-inclinado', null]);
  });

  it('un ejercicio propio creado después también se reconoce', async () => {
    const db = await setup();
    await addExercise(db, {
      name: 'Máquina rara',
      primaryMuscle: 'pecho',
      kind: 'aislamiento',
      firstVariant: { name: 'Máquina', equipment: 'maquina', unit: 'kg' },
    });
    const parsed = parseRoutineText(TEXT);
    expect((await matchExercises(db, parsed))[parsed.days[0].exercises[5].line]?.name).toBe('Máquina rara');
  });

  it('crea la rutina con sus días, biseries y descansos, sin los que no se reconocieron', async () => {
    const db = await setup();
    const parsed = parseRoutineText(TEXT);
    const id = await createFromText(db, parsed, await matchExercises(db, parsed), 'Rutina nueva');
    const r = (await getRoutine(db, id))!;
    expect(r.name).toBe('Probada');
    expect(r.days.map((d) => [d.weekday, d.name, d.exercises.length])).toEqual([
      [1, 'Pecho', 5],
      [4, 'Pierna', 1],
    ]);
    const [banca, , aperturas, laterales] = r.days[0].exercises;
    expect(banca).toMatchObject({
      sets: 4,
      repsMin: 6,
      repsMax: 8,
      restMinSec: 120,
      restMaxSec: 180,
      supersetGroup: null,
    });
    expect(aperturas.supersetGroup).not.toBeNull();
    expect(laterales.supersetGroup).toBe(aperturas.supersetGroup);
  });
});
