import { backupFileName } from '../backup';
import {
  type BackupLock,
  LOCKED_FORMAT,
  lockedFile,
  passwordProblem,
  passwordStrength,
  plainPassword,
  readLocked,
} from '../locked-backup';

const lock: BackupLock = { key: 'secreta', salt: 'c2Fs', rounds: 600_000, hint: 'la de siempre' };
const AT = '2026-12-30T10:00:00.000Z';

describe('archivo cerrado', () => {
  it('dice la fecha y la pista, y nunca la llave', () => {
    const text = lockedFile(lock, AT, 'ZGF0b3M=');
    expect(readLocked(text)).toMatchObject({ exportedAt: AT, hint: 'la de siempre', salt: 'c2Fs', rounds: 600_000 });
    expect(text).not.toContain('secreta');
  });

  it('una copia sin contraseña u otro archivo no lo es', () => {
    expect(readLocked(JSON.stringify({ format: 'gym-copia', version: 1, tables: {} }))).toBeNull();
    expect(readLocked('hola')).toBeNull();
  });

  it('reconoce la de una app más nueva y la dañada', () => {
    const file = JSON.parse(lockedFile(lock, AT, 'ZGF0b3M='));
    const read = (change: object) => readLocked(JSON.stringify({ ...file, ...change }));
    expect(read({ version: 2 })).toBe('nueva');
    expect(readLocked(lockedFile(lock, AT, 'ZGF0b3M=').slice(0, -4))).toBe('danada');
    for (const bad of [
      { data: 5 },
      { salt: null },
      { exportedAt: 'ayer' },
      { hint: {} },
      { rounds: 0 },
      { rounds: 1.5 },
    ])
      expect(read(bad)).toBe('danada');
    // Con tantas vueltas el celular se quedaría pensando horas.
    expect(read({ rounds: 9e12 })).toBe('danada');
    expect(LOCKED_FORMAT).not.toBe('gym-copia');
  });

  it('el nombre dice cuáles tienen contraseña', () => {
    expect(backupFileName('2026-12-30')).toBe('fortka-copia-2026-12-30.json');
    expect(backupFileName('2026-12-30', true)).toBe('fortka-copia-2026-12-30-cerrada.json');
  });
});

describe('contraseña', () => {
  it('pide 8 caracteres, dos veces igual y que la pista no la diga', () => {
    expect(passwordProblem('corta12', 'corta12', '')).toBe('corta');
    expect(passwordProblem('       a       ', '       a       ', '')).toBe('corta');
    expect(passwordProblem('perro azul', 'perro asul', '')).toBe('distinta');
    expect(passwordProblem('perro azul', 'perro azul', 'es Perro Azul')).toBe('pista');
    expect(passwordProblem('perro azul', 'perro azul ', 'mi mascota')).toBeNull();
  });

  it('qué tan difícil es de adivinar', () => {
    expect(passwordStrength('   ')).toBe(0);
    expect(passwordStrength('corta12')).toBe(1);
    expect(passwordStrength('perro azul')).toBe(2);
    expect(passwordStrength('mi perro azul')).toBe(3);
    expect(passwordStrength('perroazulgrande')).toBe(3);
  });

  it('una tilde escrita de otra forma es la misma, y solo salen letras simples', () => {
    expect(plainPassword('can\u0303o\u0301n 🏋 ')).toBe(plainPassword('cañón 🏋'));
    expect(plainPassword('cañón 🏋')).toMatch(/^[\x21-\x7e]+$/);
    expect(plainPassword('Perro azul')).not.toBe(plainPassword('perro azul'));
  });
});
