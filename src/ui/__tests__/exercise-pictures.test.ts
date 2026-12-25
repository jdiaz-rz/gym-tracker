import fs from 'node:fs';
import path from 'node:path';

import { MODELED_VARIANTS } from '@/domain/machine-3d';

import { EXERCISE_PICTURES } from '../exercise-pictures';

const files = fs.readdirSync(path.join(__dirname, '../../../assets/exercises'));

describe('figuras de los ejercicios', () => {
  it('cada dibujo en 3D tiene la suya, de hombre y de mujer (si falta: npm run pictures)', () => {
    expect(Object.keys(EXERCISE_PICTURES).sort()).toEqual([...MODELED_VARIANTS].sort());
    expect(files).toHaveLength(MODELED_VARIANTS.length * 2);
    for (const { hombre, mujer } of Object.values(EXERCISE_PICTURES)) {
      expect(hombre).toBeTruthy();
      expect(mujer).toBeTruthy();
    }
  });

  it('al armar el APK, que quita los guiones de los nombres, ninguna tapa a otra', () => {
    expect(new Set(files.map((f) => f.replace(/[^a-z0-9_]/g, ''))).size).toBe(files.length);
  });

  it('pesan poco: van dentro de la app', () => {
    const total = files.reduce((n, f) => n + fs.statSync(path.join(__dirname, '../../../assets/exercises', f)).size, 0);
    expect(total).toBeLessThan(2_000_000);
  });
});
