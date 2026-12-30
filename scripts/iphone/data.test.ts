/// <reference types="node" />
// Arma la base con datos inventados que usa el iPhone simulado y la lista de pantallas que recorre. Lo que sale de ahí lo
// puede ver cualquiera: aquí no va nada de una persona de verdad. Se arma como una prueba para usar el mismo código de la app;
// con `DATOS=carpeta` deja ahí los archivos, y sin ella solo comprueba que se puedan armar.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { acceptBodyLog, logMeasures } from '@/db/body-log';
import { giveConsent } from '@/db/consent';
import { migrate } from '@/db/migrations';
import { addRecordedOuting } from '@/db/outings';
import { logBodyWeight, setBirthDate, setSex } from '@/db/profile';
import { setNormalRest } from '@/db/rest';
import { getActiveRoutine } from '@/db/routine';
import { addSet } from '@/db/session';
import { setSetting } from '@/db/settings';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { markWelcomed } from '@/db/welcome';
import { loadWeek } from '@/db/week';
import { localDate } from '@/domain/logging';
import type { PathPoint } from '@/domain/outing-path';
import { isTimed } from '@/domain/routine';
import { addDays, weekStartOf } from '@/domain/week';

jest.mock('expo-sqlite', () => ({}));
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const WEEKS = 6;
/** Una vuelta por el Central Park de Nueva York, un parque público lejos de cualquier usuario. */
const PARK: [number, number][] = [
  [40.7681, -73.9772],
  [40.7725, -73.9702],
  [40.7808, -73.9641],
  [40.7893, -73.9579],
  [40.7968, -73.9523],
  [40.7995, -73.9581],
  [40.7921, -73.9634],
  [40.7836, -73.9696],
  [40.7748, -73.976],
  [40.7681, -73.9772],
];

/** Camina por esas esquinas a `speed` m/s, con un punto cada 10 m. */
function track(corners: [number, number][], speed: number): PathPoint[] {
  const points: PathPoint[] = [];
  let m = 0;
  corners.slice(1).forEach(([lat, lon], i) => {
    const [a, b] = corners[i];
    const length = Math.hypot((lat - a) * 111_195, (lon - b) * 84_200);
    for (let d = 0; d < length; d += 10)
      points.push({
        sec: (m + d) / speed,
        m: m + d,
        lat: a + ((lat - a) * d) / length,
        lon: b + ((lon - b) * d) / length,
      });
    m += length;
  });
  return points;
}

it('arma los datos inventados y la lista de pantallas', async () => {
  const keep = process.env.DATOS;
  const out = keep ?? mkdtempSync(join(tmpdir(), 'fortka-'));
  mkdirSync(out, { recursive: true });
  const today = localDate(new Date());
  const db = openTestDatabase();
  await migrate(db);
  await markWelcomed(db);
  for (const id of ['datos', 'salud'] as const) await giveConsent(db, id, new Date().toISOString());
  await setBirthDate(db, '1995-05-05');
  await setSex(db, 'hombre');
  await setNormalRest(db, 30);
  await setSetting(db, 'rest_autostart', '1');

  const routine = (await getActiveRoutine(db))!;
  const monday = weekStartOf(today);
  for (let w = WEEKS; w >= 0; w--) {
    const start = addDays(monday, -7 * w);
    await logBodyWeight(db, start, 74 + w * 0.3);
    const week = await loadWeek(db, routine, start);
    for (const { dayId, date } of week.plan) {
      if (!date || date >= today) continue;
      for (const ex of routine.days.find((d) => d.id === dayId)?.exercises ?? []) {
        const { exerciseId } = ex.options[0];
        const variant = await db.getFirstAsync<{ id: string; increment: number; equipment: string }>(
          `SELECT id, increment, equipment FROM variant WHERE exercise_id = ? LIMIT 1`,
          exerciseId,
        );
        if (!variant) continue;
        const kg = variant.equipment === 'peso_corporal' ? 0 : 30 + (WEEKS - w) * (variant.increment || 2.5);
        for (let n = 0; n < Math.min(3, ex.sets); n++)
          await addSet(db, {
            date,
            routineDayId: dayId,
            scheduledExerciseId: ex.id,
            exerciseId,
            variantId: variant.id,
            weightKg: kg,
            reps: isTimed(ex) ? 45 : Math.max(1, ex.repsMax - n),
            rir: 2,
          });
      }
    }
  }
  // Con las horas de un entreno de verdad: una serie cada 3 minutos desde las 5 de la tarde.
  await db.execAsync(`
    UPDATE exercise_set SET created_at = (
      SELECT strftime('%Y-%m-%dT%H:%M:%fZ', se.date || ' 17:00', '+' || (3 * (
        SELECT COUNT(*) FROM exercise_set o WHERE o.session_id = exercise_set.session_id AND o.rowid < exercise_set.rowid
      )) || ' minutes') FROM session se WHERE se.id = exercise_set.session_id);
    UPDATE session SET created_at = date || 'T17:00:00.000Z';
  `);

  const loop = track(PARK, 2.7);
  const length = Math.round(loop.at(-1)!.m);
  const save = (sport: 'running' | 'caminata', days: number, path: PathPoint[]) =>
    addRecordedOuting(db, sport, addDays(today, -days), {
      durationSec: Math.round(path.at(-1)!.sec),
      distanceM: Math.round(path.at(-1)!.m),
      climbM: null,
      path: [path],
    });
  await save('running', 16, track(PARK, 2.5));
  const run = await save('running', 2, loop);
  await save('caminata', 9, track(PARK, 1.4));
  // Esta perdió la señal a la mitad: ofrece completarla con la de antes.
  const walk = track(PARK, 1.4);
  const [from, to] = [length * 0.3, length * 0.45];
  const lost = await save(
    'caminata',
    1,
    walk.filter((p) => p.m < from || p.m > to),
  );

  await acceptBodyLog(db, new Date().toISOString());
  for (const [days, cm] of [
    [35, 86],
    [14, 85],
    [1, 84],
  ])
    await logMeasures(db, addDays(today, -days), [{ kind: 'cintura', cm }]);
  await setSetting(db, 'body_log_measures', JSON.stringify(['cintura']));

  const day = (await loadWeek(db, routine, today)).todayDay;
  const first = day?.exercises.find((e) => !isTimed(e));
  const pages: [string, string][] = [
    ['hoy', 'hoy?deporte=gimnasio'],
    ['semana', 'semana'],
    ['rutinas', 'rutinas'],
    ['progreso-cuerpo', 'progreso?pagina=cuerpo'],
    ['progreso-calendario', 'progreso?pagina=calendario'],
    ['progreso-avance', 'progreso?pagina=avance'],
    ['ejercicios', 'ejercicios'],
    ...(first ? [['sesion', `sesion/${first.id}`] as [string, string]] : []),
    ['editar-hoy', 'editar-hoy'],
    ['cambiar-dia', 'cambiar-dia'],
    ['editar-dia', `editar-dia/${routine.days[0].id}`],
    ['editar-rutina', `editar-rutina/${routine.id}`],
    ['ejercicio', 'ejercicio/press-banca'],
    ['ejercicio-progreso', 'ejercicio/press-banca?pagina=progreso'],
    ['ejercicio-nuevo', 'ejercicio/nuevo'],
    ['dibujo', 'dibujo/press-banca.barra'],
    ['meta', 'meta?variante=press-banca.barra'],
    ['molestia', 'molestia'],
    ['ajustes', 'ajustes'],
    ['ajuste-perfil', 'ajuste/perfil'],
    ['ajuste-descanso', 'ajuste/descanso'],
    ['ajuste-avisos', 'ajuste/avisos'],
    ['ajuste-cuerpo', 'ajuste/cuerpo'],
    ['ajuste-discos', 'ajuste/discos'],
    ['ajuste-datos', 'ajuste/datos'],
    ['politica', 'politica'],
    ['avisos', 'avisos'],
    ['nivel', 'nivel'],
    ['logros', 'logros'],
    ['titulo', 'titulo'],
    ['medidas', 'medidas'],
    ['anio', `anio/${today.slice(0, 4)}`],
    ['mes', `mes/${today.slice(0, 7)}`],
    ['historial', `historial/${addDays(today, -1)}`],
    ['imagen-gym', `imagen-gym/${today.slice(0, 7)}`],
    ['todo', 'todo'],
    ['registrar', 'hoy?deporte=running'],
    ['salidas', 'salidas'],
    ['avance', 'avance'],
    ['plan', 'plan?deporte=running'],
    ['intervalos', 'intervalos?deporte=running'],
    ['salida', 'salida?deporte=running'],
    ['recorrido', `recorrido/${run}`],
    ['mapa', `mapa/${run}`],
    ['imagen', `imagen/${run}`],
    ['recorrido-sin-senal', `recorrido/${lost}`],
    ['ruta', 'ruta?deporte=running'],
    ['grabar', 'grabar?deporte=running'],
  ];
  writeFileSync(
    join(out, 'pantallas.txt'),
    pages.map(([name, to], i) => `${String(i + 1).padStart(2, '0')}-${name}\tgym://${to}`).join('\n'),
  );
  writeFileSync(join(out, 'hoja.txt'), first ? `gym://sesion/${first.id}` : '');
  // El GPS simulado corre por el mismo parque; varias vueltas, para que no se acabe a mitad de la prueba.
  writeFileSync(
    join(out, 'camino.txt'),
    Array(3)
      .fill(PARK)
      .flat()
      .map((p) => p.join(','))
      .join('\n') + '\n',
  );
  const file = join(out, 'gym.db');
  rmSync(file, { force: true });
  await db.execAsync(`VACUUM INTO '${file.replaceAll('\\', '/')}'`);

  expect(existsSync(file)).toBe(true);
  expect(readFileSync(join(out, 'pantallas.txt'), 'utf8')).not.toContain('undefined');
  expect((await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM exercise_set'))!.n).toBeGreaterThan(200);
  if (!keep) rmSync(out, { recursive: true, force: true });
});
