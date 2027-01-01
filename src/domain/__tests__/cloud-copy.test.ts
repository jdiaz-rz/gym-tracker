import { CODE_LENGTH, cleanCode, cloudFile, makeCode, readCloud, readCode, showCode } from '../cloud-copy';

const OPEN = { schemaVersion: 44, tables: {} };

describe('código de recuperación', () => {
  const code = makeCode(Uint8Array.from({ length: 32 }, (_, i) => i * 7));

  it('tiene 20 letras sin las que se confunden', () => {
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]+$/);
    // Las 32 salen, y todas por igual: 256 se reparte exacto.
    const all = Array.from({ length: 256 }, (_, i) => makeCode(new Uint8Array(CODE_LENGTH).fill(i))[0]);
    expect(new Set(all).size).toBe(32);
    expect(new Set(all.map((l) => all.filter((x) => x === l).length))).toEqual(new Set([8]));
  });

  it('se lee como lo escriba la persona', () => {
    expect(showCode(code)).toMatch(/^(.{4}-){4}.{4}$/);
    expect(readCode(showCode(code))).toBe(code);
    expect(readCode(` ${showCode(code).toLowerCase().replaceAll('-', ' ')} `)).toBe(code);
    expect(readCode('OIL0-0000-0000-0000-0000')).toBe('01100000000000000000');
  });

  it('al escribirlo deja solo lo que puede ir', () => {
    expect(cleanCode('k7q-m 2fu!x')).toBe('K7QM2FX');
    expect(cleanCode(`${showCode(code)}-ABCD`)).toBe(code);
  });

  it('dice si no puede ser un código', () => {
    expect(readCode('')).toBeNull();
    expect(readCode(code.slice(1))).toBeNull();
    expect(readCode(`${code}0`)).toBeNull();
    expect(readCode('U'.repeat(CODE_LENGTH))).toBeNull();
  });
});

describe('archivo de la nube', () => {
  const text = cloudFile('2026-12-20T15:00:00.000Z', OPEN, 'AAAA');

  it('se lee lo que se escribió', () => {
    expect(readCloud(text)).toMatchObject({ exportedAt: '2026-12-20T15:00:00.000Z', open: OPEN, closed: 'AAAA' });
  });

  it('distingue una más nueva de una dañada', () => {
    expect(readCloud(text.replace('"version":2', '"version":3'))).toBe('nueva');
    // Las de la app 1.0.1, con las fotos adentro, se siguen abriendo.
    expect(readCloud(text.replace('"version":2', '"version":1'))).toMatchObject({ version: 1 });
    expect(readCloud(text.slice(0, -5))).toBe('danada');
    expect(readCloud('null')).toBe('danada');
    expect(readCloud('{"format":"gym-copia"}')).toBe('danada');
    expect(readCloud(text.replace('2026-12-20', 'ayer'))).toBe('danada');
    expect(readCloud(text.replace('"tables":{}', '"tables":null'))).toBe('danada');
  });
});
