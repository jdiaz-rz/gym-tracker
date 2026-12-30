/// <reference types="node" />
// En iPhone la hora y la batería las manda la navegación: un `StatusBar` suelto no hace nada y quedan negras sobre negro.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

test('solo `screen-bar` y la raíz usan StatusBar', () => {
  const src = join(__dirname, '../..');
  const users = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.tsx') && readFileSync(join(src, f), 'utf8').includes("from 'expo-status-bar'"))
    .map((f) => f.replaceAll('\\', '/'))
    .sort();
  expect(users).toEqual(['app/_layout.tsx', 'ui/screen-bar.tsx']);
});
