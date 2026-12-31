/// <reference types="node" />
// «Algo falló» cuelga de un ajuste de Expo Router que todavía se llama `unstable_`: si una versión nueva le cambia el nombre,
// la app volvería a cerrarse sin avisar.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '../../..');
const layout = readFileSync(join(root, 'src/app/_layout.tsx'), 'utf8');

test('la raíz cambia por «Algo falló» la pantalla que falle, y también la app entera', () => {
  expect(layout).toContain('export const unstable_settings = { screenErrorBoundary: ScreenFailed };');
  expect(layout).toContain('export { AppFailed as ErrorBoundary };');
});

test('Expo Router todavía lee ese ajuste', () => {
  const router = readFileSync(join(root, 'node_modules/expo-router/build/useScreens.js'), 'utf8');
  expect(router).toContain('unstable_settings?.screenErrorBoundary');
});
