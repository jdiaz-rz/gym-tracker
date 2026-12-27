/// <reference types="node" />
// Lo que corre en el hilo de la pantalla no puede llamar funciones normales: en el celular eso cierra la app, y en la web
// no se nota. Pasa sin querer al escribir una función dentro de un worklet: el compilador de React la saca afuera.
import { transformSync } from '@babel/core';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.tsx?$/.test(f) && !/__tests__|\.web\./.test(f))
  .map((f) => join('src', f))
  .filter((f) => /worklet|react-native-(reanimated|gesture-handler)/.test(readFileSync(f, 'utf8')));

/** Las funciones sacadas afuera que usa algún worklet, compilado como para Android. */
function strays(code: string, filename: string): string[] {
  const out = transformSync(code, {
    filename: resolve(filename),
    presets: [['babel-preset-expo', {}]],
    caller: {
      name: 'metro',
      platform: 'android',
      engine: 'hermes',
      isDev: false,
      supportsReactCompiler: true,
      projectRoot: process.cwd(),
    } as never,
    babelrc: false,
    configFile: false,
  })!.code!;
  const used = [...out.matchAll(/let\s*\{?\[?([^=;]*?)\]?\}?\s*=\s*this\.__closure/g)].flatMap((m) => m[1].split(','));
  return used.filter((name) => /^_temp\d*$/.test(name.trim()) && !out.includes(`${name.trim()}.__workletHash`));
}

it('encuentra el error que cerraba la app', () => {
  const bad = `
    import { useFrameCallback } from 'react-native-reanimated';
    export function useBad(x) {
      useFrameCallback(() => { 'worklet'; const twice = (d) => d * 2; x.set(twice(x.get())); });
    }`;
  expect(strays(bad, 'src/ui/zz-bad.tsx')).toHaveLength(1);
});

it.each(files)('%s', (file) => {
  expect(strays(readFileSync(file, 'utf8'), file)).toEqual([]);
});
