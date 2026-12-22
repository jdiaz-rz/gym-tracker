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
    const drawn = new Set([...m.fixed, ...m.moving.pieces].flatMap((p) => (p.part ? [p.part] : [])));
    expect([...drawn].sort()).toEqual([...m.parts].sort());
  });

  it.each(MODELED_VARIANTS)('%s: nada queda bajo el piso, ni al final del movimiento', (id) => {
    const m = machine3D(id)!;
    const heights = (pieces: typeof m.fixed, drop: number) =>
      pieces.flatMap((p) => (p.kind === 'tube' ? [p.from[1] + drop, p.to[1] + drop] : [p.at[1] + drop]));
    const all = [...heights(m.fixed, 0), ...heights(m.moving.pieces, m.moving.travel[1])];
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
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
