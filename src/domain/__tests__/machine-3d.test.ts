import { CATALOG_SEED } from '@/db/catalog-seed';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

import { BUILDS, jointIndex, placed, solve } from '../figure-3d/rig';
import { personSkin } from '../figure-3d/skin';
import { FREE_MODELS } from '../free-3d';
import { PRESET_SETTINGS } from '../machine';
import { MODELED_VARIANTS, PART_SETTING, type Piece, type Vec3, machine3D, moved } from '../machine-3d';

describe('máquinas en 3D', () => {
  it('todo lo que trae la app tiene modelo; lo que agrega la persona no', () => {
    const missing = CATALOG_SEED.flatMap((e) => e.variants)
      .filter((v) => !machine3D(v.id))
      .map((v) => v.id);
    expect(missing).toEqual([]);
    expect(machine3D('mi-maquina')).toBeNull();
    expect(machine3D('constructor')).toBeNull();
  });

  it.each(MODELED_VARIANTS)('%s es de una variante del catálogo', (id) => {
    const ids = CATALOG_SEED.flatMap((e) => e.variants.map((v) => v.id));
    expect(ids).toContain(id);
  });

  it.each(MODELED_VARIANTS)('%s: cada parte que se puede tocar está dibujada y al revés', (id) => {
    const m = machine3D(id)!;
    const groups = [...m.moving, ...(m.person?.held ?? [])];
    const drawn = new Set([...m.fixed, ...groups.flatMap((g) => g.pieces)].flatMap((p) => (p.part ? [p.part] : [])));
    expect([...drawn].sort()).toEqual([...m.parts].sort());
  });

  it.each(MODELED_VARIANTS)('%s: nada queda bajo el piso, ni al final del movimiento', (id) => {
    const m = machine3D(id)!;
    const points = (p: Piece) => (p.kind === 'tube' ? [p.from, p.to] : [p.at]);
    const all = [
      ...m.fixed.flatMap(points),
      ...m.moving.flatMap((g) => g.pieces.flatMap(points).flatMap((p) => [p, moved(g, p, 1)])),
    ];
    expect(Math.min(...all.map((p) => p[1]))).toBeGreaterThanOrEqual(0);
  });

  const WITH_CABLES = MODELED_VARIANTS.filter((id) => machine3D(id)!.cables);

  it.each(WITH_CABLES)('%s: las placas suben lo que sale de cable, sin pasarse', (id) => {
    const { cables = [], moving } = machine3D(id)!;
    // Por columna: las placas van justo después de su agarre (o de sus brazos, sin cable a la vista).
    const stacks = moving.flatMap((g, i) => (g.pieces.some((p) => p.part === 'placas') ? [i] : []));
    expect(stacks.length).toBeGreaterThan(0);
    for (const n of stacks) {
      const i = n - 1;
      const rise = moving[n].travel[1];
      const pulled = cables.find((c) => c.to.moves === i);
      if (pulled) {
        const lengthAt = (k: number) =>
          Math.hypot(...moved(moving[i], pulled.to.at, k).map((v, n) => v - pulled.from.at[n]));
        expect(rise).toBeCloseTo(lengthAt(1) - lengthAt(0));
      }
      // La pantorrilla se mueve muy poco; en las demás se tiene que notar.
      expect(rise).toBeGreaterThan(id.startsWith('pantorrilla') ? 0.12 : 0.25);
      const stack = cables.find((c) => c.to.moves === n)!;
      expect(stack.to.at[1] + rise).toBeLessThan(stack.from.at[1]);
    }
  });

  it('los brazos del press terminan donde quedan las manos con los brazos estirados', () => {
    // La máquina mira hacia -x: empujar es avanzar en -x (pecho) o subir (militar).
    const hands = (id: string) => {
      const arms = machine3D(id)!.moving[0];
      const grip = arms.pieces.find((p) => p.part === 'manijas' && p.kind === 'tube')!;
      const from = grip.kind === 'tube' ? grip.from : grip.at;
      const to = moved(arms, from, 1);
      return [from[0] - to[0], to[1] - from[1]];
    };
    const near = ([a, b]: number[], [x, y]: number[]) => {
      expect(a).toBeCloseTo(x);
      expect(b).toBeCloseTo(y);
    };
    near(hands('press-pecho-sentado.maquina'), [0.4, 0.05]);
    near(hands('press-inclinado.maquina'), [0.34, 0.24]);
    near(hands('press-declinado.maquina'), [0.38, -0.15]);
    near(hands('press-militar.maquina'), [0, 0.52]);
  });

  it('extensión y curl: el rodillo gira alrededor de la rodilla hacia donde va el pie', () => {
    // La persona mira hacia -x. Devuelve el rodillo respecto al eje al terminar: [hacia -x, arriba].
    const roller = (id: string) => {
      const arm = machine3D(id)!.moving[0];
      const pad = arm.pieces.find((p) => p.part === 'rodillo' && p.finish === 'pad')!;
      const [px, py] = arm.turn!.pivot;
      const [x, y] = moved(arm, pad.kind === 'tube' ? pad.from : pad.at, 1);
      return [px - x, y - py];
    };
    const [extF, extY] = roller('extension-cuadriceps.maquina');
    expect(extF).toBeGreaterThan(0.35);
    expect(Math.abs(extY)).toBeLessThan(0.15);
    const [sitF, sitY] = roller('curl-femoral-sentado.maquina');
    expect(sitF).toBeLessThan(0);
    expect(sitY).toBeLessThan(-0.3);
    const [lieF, lieY] = roller('curl-femoral-tumbado.maquina');
    // Acostado, la cabeza va hacia las placas (-x).
    expect(lieF).toBeGreaterThan(0);
    expect(lieY).toBeGreaterThan(0.25);
  });

  it('hack: el respaldo baja por la guía sin llegar a la plataforma, que está quieta', () => {
    const { fixed, moving } = machine3D('sentadilla-hack.maquina')!;
    const [dx, dy] = moving[0].travel;
    expect(dy).toBeLessThan(-0.3);
    expect(dx).toBeLessThan(-0.2); // baja hacia adelante, donde están los pies
    const at = (p?: Piece) => (p && p.kind === 'block' ? p.at : [NaN, NaN]);
    const feet = at(fixed.find((p) => p.part === 'plataforma'));
    const back = at(moving[0].pieces.find((p) => p.part === 'respaldo'));
    expect(moving[0].pieces.some((p) => p.part === 'plataforma')).toBe(false);
    // Medio respaldo (0,42) y todavía queda espacio para las piernas dobladas.
    expect(Math.hypot(back[0] + dx - feet[0], back[1] + dy - feet[1])).toBeGreaterThan(0.62);
  });

  it('aperturas: las manos se juntan al frente; en las invertidas se abren a los lados', () => {
    const hands = (id: string, k: number) =>
      machine3D(id)!
        .moving.slice(0, 2)
        .map((arm) => {
          const grip = arm.pieces.find((p) => p.part === 'manijas')!;
          return moved(arm, grip.kind === 'tube' ? grip.from : grip.at, k);
        });
    const gap = (id: string, k: number) => Math.abs(hands(id, k)[0][2] - hands(id, k)[1][2]);
    expect(gap('peck-deck.maquina', 0)).toBeGreaterThan(1.3);
    expect(gap('peck-deck.maquina', 1)).toBeLessThan(0.25);
    expect(gap('pajaros.maquina', 0)).toBeLessThan(0.4);
    expect(gap('pajaros.maquina', 1)).toBeGreaterThan(1.3);
    // Los dos lados van parejos, y se juntan delante de quien se sienta (hacia -x).
    const [a, b] = hands('peck-deck.maquina', 1);
    expect(a[0]).toBeCloseTo(b[0]);
    expect(a[2]).toBeCloseTo(-b[2]);
    expect(a[0]).toBeLessThan(hands('peck-deck.maquina', 0)[0][0]);
  });

  it('abductores abren las piernas y aductores las cierran, parejo a los dos lados', () => {
    const gap = (id: string, k: number) => {
      const [a, b] = machine3D(id)!
        .moving.slice(0, 2)
        .map((leg) => {
          const pad = leg.pieces.find((p) => p.part === 'almohadillas' && p.finish === 'pad')!;
          return moved(leg, pad.kind === 'tube' ? pad.to : pad.at, k);
        });
      expect(a[2]).toBeCloseTo(-b[2]);
      return a[2] - b[2];
    };
    expect(gap('abductor.maquina', 1)).toBeGreaterThan(gap('abductor.maquina', 0) + 0.5);
    expect(gap('aductor.maquina', 1)).toBeLessThan(gap('aductor.maquina', 0) - 0.5);
    // Cerradas, las almohadillas (13 cm) no se atraviesan mucho una con otra.
    expect(gap('aductor.maquina', 1)).toBeGreaterThan(0.12);
  });

  it('lumbar, crunch, pullover y predicador se mueven hacia donde va el cuerpo', () => {
    // La máquina mira hacia -x. Cuánto avanza al frente y cuánto sube la punta de la palanca.
    const shift = (id: string, part: string) => {
      const arm = machine3D(id)!.moving[0];
      const tip = arm.pieces.find(
        (p) => p.part === part && (p.finish === 'pad' || p.finish === 'accent') && p.kind === 'tube' && p.width > 0.04,
      )!;
      const from = tip.kind === 'tube' ? tip.from : tip.at;
      const to = moved(arm, from, 1);
      return [from[0] - to[0], to[1] - from[1]];
    };
    expect(shift('extension-lumbar.maquina', 'rodillo')[0]).toBeLessThan(-0.35); // hacia atrás
    const crunch = shift('curl-abdomen.maquina', 'rodillo');
    expect(crunch[0]).toBeGreaterThan(0.15); // adelante y abajo
    expect(crunch[1]).toBeLessThan(-0.15);
    const pullover = shift('pull-over.maquina', 'manijas');
    expect(pullover[0]).toBeGreaterThan(0.5); // de arriba de la cabeza al abdomen
    expect(pullover[1]).toBeLessThan(-0.8);
    expect(shift('curl-predicador.maquina', 'manijas')[1]).toBeGreaterThan(0.4); // hacia arriba
  });

  it('remo en T: al jalar, las manijas suben hacia el pecho', () => {
    const [arms] = machine3D('remo-t.maquina')!.moving;
    const grip = arms.pieces.find((p) => p.part === 'manijas')!;
    const from = grip.kind === 'tube' ? grip.from : grip.at;
    expect(moved(arms, from, 1)[1] - from[1]).toBeGreaterThan(0.3);
  });

  it.each([
    // Parte, y cuánto debe avanzar en x (el fondo es +x) y subir desde que empieza hasta que termina.
    ['jalon-pecho.maquina', 'manijas', [0.02, -0.58]],
    ['remo-maquina.maquina', 'manijas', [0.4, -0.02]],
    ['fondos.maquina', 'manijas', [0, -0.34]],
    ['dominadas.asistida', 'rodillera', [0, -0.38]],
    ['fondos.asistida', 'rodillera', [0, -0.32]],
    ['prensa.horizontal', 'respaldo', [0.36, 0]],
    ['pantorrilla-pie.maquina', 'hombreras', [0, 0.16]],
    ['pantorrilla-sentado.maquina', 'rodillo', [-0.02, 0.075]],
    ['encogimientos.maquina', 'manijas', [0.01, 0.105]],
    ['hip-thrust.maquina', 'rodillo', [0.045, 0.39]],
    ['extension-sobre-cabeza.maquina', 'manijas', [-0.3, 0.44]],
    ['extension-lumbar.discos', 'disco', [-0.2, 0.54]],
  ] as const)('%s: se mueve hacia donde va el cuerpo', (id, part, [dx, dy]) => {
    const group = machine3D(id)!.moving[0];
    const pieces = group.pieces.filter((p) => p.part === part);
    const piece = pieces.find((p) => p.finish === 'pad') ?? pieces[0];
    const from = piece.kind === 'tube' ? piece.from : piece.at;
    const to = moved(group, from, 1);
    expect(Math.abs(to[0] - from[0] - dx)).toBeLessThan(0.06);
    expect(Math.abs(to[1] - from[1] - dy)).toBeLessThan(0.06);
  });

  it('elevaciones laterales: los brazos suben hacia su lado hasta la altura del hombro, parejo', () => {
    const { moving } = machine3D('elevaciones-laterales.maquina')!;
    const [a, b] = moving.slice(0, 2).map((arm) => {
      const pad = arm.pieces.find((p) => p.finish === 'pad')!;
      const end = moved(arm, pad.kind === 'tube' ? pad.from : pad.at, 1);
      return [end[2], end[1] - arm.turn!.pivot[1]];
    });
    expect(a[0]).toBeGreaterThan(0.45);
    expect(b[0]).toBeCloseTo(-a[0]);
    expect(Math.abs(a[1])).toBeLessThan(0.1);
  });

  const SMITH = CATALOG_SEED.flatMap((e) => e.variants).filter((v) => v.equipment === 'smith');

  it.each(SMITH.map((v) => v.id))(
    '%s: los topes frenan apenas debajo del recorrido y la barra no toca el piso',
    (id) => {
      const { fixed, moving } = machine3D(id)!;
      const bar = moving[0].pieces.find((p) => p.part === 'barra' && p.kind === 'tube')!;
      const start = bar.kind === 'tube' ? bar.from[1] : 0;
      const low = Math.min(start, start + moving[0].travel[1]);
      const stop = fixed.find((p) => p.part === 'topes' && p.kind === 'block')!;
      const height = stop.kind === 'block' ? stop.at[1] : 0;
      expect(low - height).toBeGreaterThan(0.09);
      expect(low - height).toBeLessThan(0.15);
      expect(low).toBeGreaterThan(0.225); // radio de los discos
    },
  );

  it('todas llevan a su persona', () => {
    expect(MODELED_VARIANTS.filter((id) => !machine3D(id)!.person)).toEqual([]);
  });

  const RIDDEN = MODELED_VARIANTS.filter((id) => !(id in FREE_MODELS));

  const RIDDEN_BY_SEX = RIDDEN.flatMap((id) => (['hombre', 'mujer'] as const).map((sex) => [id, sex] as const));

  it.each(RIDDEN_BY_SEX)(
    '%s, %s: alcanza manijas y rodillo en todo el recorrido, sin enterrarse en el piso',
    (id, sex) => {
      const person = machine3D(id)!.person!;
      const { points, joints, weights } = personSkin(person.openHands ? 'open' : 'fist', sex);
      for (const k of [0, 0.25, 0.5, 0.75, 1]) {
        const pose = person.pose(k);
        const frame = solve(pose, BUILDS[sex]);
        const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        expect([k, far(frame.grips[0].at, pose.arm.grip) < 0.006]).toEqual([k, true]);
        expect([k, far(frame.at[jointIndex('tobillo')], pose.leg.ankle) < 0.006]).toEqual([k, true]);
        const heights = joints.map(
          (j, i) => placed(frame, [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]], j, weights[i])[1],
        );
        expect(heights.reduce((low, y) => Math.min(low, y))).toBeGreaterThan(-0.012);
      }
      expect(Object.keys(person.cues).length).toBeGreaterThan(1);
    },
  );

  it('las partes con ajuste usan los nombres de los ajustes de la máquina', () => {
    for (const name of Object.values(PART_SETTING)) expect(PRESET_SETTINGS).toContain(name);
  });

  it('cada parte tiene nombre y explicación en los dos idiomas', () => {
    for (const id of MODELED_VARIANTS)
      for (const part of machine3D(id)!.parts)
        for (const t of [es, en]) {
          expect(t.machine3d.parts[part].name).not.toBe('');
          expect(t.machine3d.parts[part].what).not.toBe('');
        }
  });
});
