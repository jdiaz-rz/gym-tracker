/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(__dirname, '../..');

it('nadie usa `void algo;` para repetir un efecto: React Compiler lo borra', () => {
  const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f));
  expect(files.length).toBeGreaterThan(300);
  expect(files.filter((f) => /^\s+void [a-zA-Z.]+;/m.test(readFileSync(join(SRC, f), 'utf8')))).toEqual([]);
});
