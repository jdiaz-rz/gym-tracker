import { CATALOG_SEED } from '@/db/catalog-seed';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

import { PRESET_SETTINGS } from '../machine';
import { MODELED_VARIANTS, PART_SETTING, machine3D } from '../machine-3d';

describe('máquinas en 3D', () => {
  it('la prensa 45° tiene modelo y la horizontal todavía no', () => {
    expect(machine3D('prensa.45')).not.toBeNull();
    expect(machine3D('prensa.horizontal')).toBeNull();
    expect(machine3D('constructor')).toBeNull();
  });

  it.each(MODELED_VARIANTS)('%s es de una variante del catálogo', (id) => {
    const ids = CATALOG_SEED.flatMap((e) => e.variants.map((v) => v.id));
    expect(ids).toContain(id);
  });

  it.each(MODELED_VARIANTS)('%s: cada parte que se puede tocar está dibujada y al revés', (id) => {
    const m = machine3D(id)!;
    const drawn = new Set([...m.fixed, ...m.moving.flatMap((g) => g.pieces)].flatMap((p) => (p.part ? [p.part] : [])));
    expect([...drawn].sort()).toEqual([...m.parts].sort());
  });

  it.each(MODELED_VARIANTS)('%s: nada queda bajo el piso, ni al final del movimiento', (id) => {
    const m = machine3D(id)!;
    const heights = (pieces: typeof m.fixed, drop: number) =>
      pieces.flatMap((p) => (p.kind === 'tube' ? [p.from[1] + drop, p.to[1] + drop] : [p.at[1] + drop]));
    const all = [...heights(m.fixed, 0), ...m.moving.flatMap((g) => heights(g.pieces, g.travel[1]))];
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
  });

  const WITH_CABLES = MODELED_VARIANTS.filter((id) => machine3D(id)!.cables);

  it.each(WITH_CABLES)('%s: al jalar, el cable se alarga y las placas suben lo mismo sin pasarse', (id) => {
    const { cables = [], moving } = machine3D(id)!;
    // Por columna: grupo par = agarre, grupo siguiente = sus placas.
    for (let i = 0; i < moving.length; i += 2) {
      const pulled = cables.find((c) => c.to.moves === i)!;
      const lengthAt = (k: number) =>
        Math.hypot(...pulled.to.at.map((v, n) => v + moving[i].travel[n] * k - pulled.from.at[n]));
      const rise = moving[i + 1].travel[1];
      expect(rise).toBeCloseTo(lengthAt(1) - lengthAt(0));
      expect(rise).toBeGreaterThan(0.25);
      const stack = cables.find((c) => c.to.moves === i + 1)!;
      expect(stack.to.at[1] + rise).toBeLessThan(stack.from.at[1]);
    }
  });

  it('todas las variantes de polea tienen modelo, menos las que usan otra máquina', () => {
    const missing = CATALOG_SEED.flatMap((e) => e.variants)
      .filter((v) => v.equipment === 'polea' && !machine3D(v.id))
      .map((v) => v.id);
    expect(missing.sort()).toEqual([
      'curl-predicador.polea',
      'jalon-pecho.ancho',
      'jalon-pecho.neutro',
      'remo-sentado-polea.ancho',
      'remo-sentado-polea.v',
    ]);
  });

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
