import { DEFAULTS, findExercise, parseRoutineText } from '../routine-text';

const EXAMPLE = `RUTINA: Mi rutina
DÍA: Lunes | Pecho/Espalda
Press de banca | 4 | 6-8 | 1-2 en reserva | 2-3 min
Aperturas en máquina | 3 | 12-15 | al fallo | 1-1.5 min
+ Remo en máquina | 3 | 10-12 | al fallo | 1-1.5 min | agarre neutro
DÍA: Miércoles | Pierna
Sentadilla | 4 | 6-8 | 2 en reserva | 3 min`;

describe('leer una rutina escrita', () => {
  it('entiende el formato de ejemplo', () => {
    const r = parseRoutineText(EXAMPLE);
    expect(r.name).toBe('Mi rutina');
    expect(r.skipped).toEqual([]);
    expect(r.days.map((d) => [d.weekday, d.name, d.exercises.length])).toEqual([
      [1, 'Pecho/Espalda', 3],
      [3, 'Pierna', 1],
    ]);
    const [banca, aperturas, remo] = r.days[0].exercises;
    expect(banca).toMatchObject({
      name: 'Press de banca',
      sets: 4,
      repsMin: 6,
      repsMax: 8,
      restMinSec: 120,
      restMaxSec: 180,
    });
    expect(banca.effort).toEqual({ kind: 'reserva', min: 1, max: 2 });
    expect(aperturas).toMatchObject({ effort: { kind: 'fallo' }, restMinSec: 60, restMaxSec: 90, withPrevious: false });
    expect(remo).toMatchObject({ name: 'Remo en máquina', withPrevious: true, note: 'agarre neutro', filled: [] });
    expect(r.days[1].exercises[0]).toMatchObject({ effort: { kind: 'reserva', min: 2, max: 2 }, restMinSec: 180 });
  });

  it('tolera viñetas, negritas, tablas, inglés y texto de más', () => {
    const r = parseRoutineText(`¡Claro! Aquí tienes tu rutina:
\`\`\`
**ROUTINE:** Push Pull
### DAY: Tuesday | Push
| Exercise | Sets | Reps | Effort | Rest |
|---|---|---|---|---|
| Bench press | 4 | 6–8 | RIR 1-2 | 90 s |
- Lateral raise | 3 sets | 12 a 15 | to failure | 1:30
\`\`\`
Espero que te sirva.`);
    expect(r.name).toBe('Push Pull');
    expect(r.days).toHaveLength(1);
    expect(r.days[0]).toMatchObject({ weekday: 2, name: 'Push' });
    expect(r.days[0].exercises.map((e) => [e.name, e.sets, e.repsMin, e.repsMax, e.restMinSec])).toEqual([
      ['Bench press', 4, 6, 8, 90],
      ['Lateral raise', 3, 12, 15, 90],
    ]);
    expect(r.days[0].exercises[1].effort).toEqual({ kind: 'fallo' });
    expect(r.skipped.map((x) => x.line)).toEqual([1, 10]);
  });

  it('rellena lo que falta y lo marca', () => {
    const r = parseRoutineText('DÍA: Viernes | Brazo\nCurl martillo | | |');
    const e = r.days[0].exercises[0];
    expect(e).toMatchObject({ sets: DEFAULTS.sets, repsMin: 8, repsMax: 12, restMinSec: 60, restMaxSec: 90 });
    expect(e.filled).toEqual(['sets', 'reps', 'effort', 'rest']);
  });

  it('sin día de la semana o repetido, usa el siguiente libre y lo avisa', () => {
    const r = parseRoutineText(
      'DÍA: Pecho\nPress | 3 | 8\nDÍA: Lunes | Espalda\nRemo | 3 | 8\nDÍA: Lunes | Pierna\nPrensa | 3 | 10',
    );
    expect(r.days.map((d) => [d.name, d.weekday, d.movedFrom])).toEqual([
      ['Pecho', 1, 'missing'],
      ['Espalda', 2, 'taken'],
      ['Pierna', 3, 'taken'],
    ]);
  });

  it('una línea de ejercicio antes de cualquier día no se usa', () => {
    const r = parseRoutineText('Press | 3 | 8\nDÍA: Lunes\nRemo | 3 | 8');
    expect(r.skipped.map((x) => x.line)).toEqual([1]);
    expect(r.days[0]).toMatchObject({ weekday: 1, name: 'Lunes' });
  });
});

describe('encontrar el ejercicio por su nombre', () => {
  const catalog = [
    { id: 'press-banca', name: 'Press de banca', aliases: ['Bench press', 'banca'] },
    { id: 'press-inclinado', name: 'Press inclinado', aliases: ['Incline press'] },
    { id: 'curl-barra', name: 'Curl con barra', aliases: [] },
    { id: 'curl', name: 'Curl', aliases: [] },
  ];

  it('por nombre o alias, sin importar tildes ni mayúsculas', () => {
    expect(findExercise('press DE BANCA', catalog)?.id).toBe('press-banca');
    expect(findExercise('Bench Press', catalog)?.id).toBe('press-banca');
    expect(findExercise('Curl con barra', catalog)?.id).toBe('curl-barra');
  });

  it('si trae el equipo al final, usa el más largo con que empieza', () => {
    expect(findExercise('Press inclinado con mancuernas', catalog)?.id).toBe('press-inclinado');
    expect(findExercise('Press de banca (barra)', catalog)?.id).toBe('press-banca');
    expect(findExercise('Curl con barra Z', catalog)?.id).toBe('curl-barra');
    expect(findExercise('Hip thrust', catalog)).toBeNull();
  });
});
