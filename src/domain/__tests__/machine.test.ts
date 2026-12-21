import { newSettingName, parseSettings, serializeSettings, settingsSummary, stepLevel } from '../machine';
import { es } from '@/i18n/es';

describe('ajustes de la máquina', () => {
  it('muestra siempre los de fábrica y después los propios', () => {
    const list = parseSettings(
      JSON.stringify([
        { name: 'Agarre', level: null },
        { name: 'Asiento', level: 4 },
      ]),
    );
    expect(list.map((s) => [s.name, s.level, s.custom])).toEqual([
      ['Asiento', 4, false],
      ['Respaldo', null, false],
      ['Rodillo / almohadilla', null, false],
      ['Altura de polea o soporte', null, false],
      ['Agarre', null, true],
    ]);
    expect(settingsSummary(list, es)).toBe('Asiento 4');
  });

  it('guarda solo lo necesario y vuelve a leerlo igual', () => {
    const list = parseSettings(null);
    expect(serializeSettings(list)).toBeNull();
    list[1].level = 2;
    list.push({ name: 'Agarre', level: null, custom: true });
    expect(parseSettings(serializeSettings(list))).toEqual(list);
  });

  it('tolera datos dañados', () => {
    expect(parseSettings('no es json')).toHaveLength(4);
    expect(parseSettings(JSON.stringify([{ name: 'Asiento', level: -3 }, { level: 2 }]))[0].level).toBeNull();
  });

  it('las flechas empiezan en 1 y bajar de 1 lo deja vacío', () => {
    expect(stepLevel(null, 1)).toBe(1);
    expect(stepLevel(null, -1)).toBeNull();
    expect(stepLevel(1, -1)).toBeNull();
    expect(stepLevel(4, 1)).toBe(5);
    expect(stepLevel(99, 1)).toBe(99);
  });

  it('no deja nombres vacíos ni repetidos', () => {
    const list = parseSettings(null);
    expect(newSettingName('  ', list)).toBeNull();
    expect(newSettingName('asiento', list)).toBeNull();
    expect(newSettingName('  Altura   del   brazo ', list)).toBe('Altura del brazo');
  });
});
