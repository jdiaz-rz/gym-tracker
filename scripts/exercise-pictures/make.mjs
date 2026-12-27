// Saca la figura pequeña y quieta de cada ejercicio (`assets/exercises/`), a partir de su dibujo en 3D.
// Se corre después de agregar o cambiar un dibujo, con `npm run web` abierto en otra ventana:
//   npm run pictures              todas
//   npm run pictures -- remo-t    solo las que empiezan así (se pueden poner varias)
// Usa Edge (o el navegador de BROWSER_PATH) sin mostrarlo, y pone por un momento una pantalla de paso en la app.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'assets/exercises');
const PAGE = path.join(ROOT, 'src/app/figuras-de-paso.tsx');
const LIST = path.join(ROOT, 'src/ui/exercise-pictures.ts');
const BROWSER = process.env.BROWSER_PATH ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const URL = 'http://figuras.localhost:8081/figuras-de-paso';
const WORKERS = 3;
const only = process.argv.length > 2 ? process.argv.slice(2) : [''];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** El punto queda como raya baja: en el nombre de un archivo separaría la extensión. */
const fileOf = (id, sex) => `${id.replace('.', '_')}_${sex[0]}.webp`;

async function browser(n) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'figuras-'));
  const port = 9521 + n;
  const app = spawn(
    BROWSER,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      '--no-first-run',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  let page;
  for (let i = 0; i < 40 && !page; i++) {
    await sleep(300);
    const tabs = await fetch(`http://127.0.0.1:${port}/json`).then(
      (r) => r.json(),
      () => [],
    );
    page = tabs.find((t) => t.type === 'page');
  }
  if (!page) throw new Error('No abrió el navegador');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (socket.onopen = r));
  let last = 0;
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
  };
  const send = (method, params = {}) =>
    new Promise((done) => {
      waiting.set(++last, done);
      socket.send(JSON.stringify({ id: last, method, params }));
    });
  const run = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  await send('Page.navigate', { url: URL });
  for (let i = 0; !(await run('!!window.takePicture').catch(() => false)); i++) {
    if (i > 180) throw new Error(`No abrió ${URL}. ¿Está corriendo «npm run web»?`);
    await sleep(500);
  }
  const close = async () => {
    await Promise.race([send('Browser.close'), sleep(2000)]);
    app.kill();
    await sleep(500);
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch {
      // El navegador todavía la tiene abierta: es una carpeta temporal y el sistema la borra después.
    }
  };
  return { run, close };
}

fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync(path.join(import.meta.dirname, 'page.tsx'), PAGE);
const browsers = [];
try {
  // El primero espera a que la app se arme; los demás ya la encuentran lista.
  browsers.push(await browser(0));
  browsers.push(...(await Promise.all(Array.from({ length: WORKERS - 1 }, (_, i) => browser(i + 1)))));
  const all = await browsers[0].run('window.pictureIds');
  const jobs = all
    .filter((id) => only.some((start) => id.startsWith(start)))
    .flatMap((id) => ['hombre', 'mujer'].map((sex) => [id, sex]));
  let bytes = 0;
  const total = jobs.length;
  await Promise.all(
    browsers.map(async ({ run }) => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const [id, sex] = job;
        const image = await Promise.race([
          run(`window.takePicture(${JSON.stringify(id)}, ${JSON.stringify(sex)})`),
          sleep(15_000).then(() => Promise.reject(new Error(`${id} no terminó`))),
        ]);
        const file = Buffer.from(image.split(',')[1], 'base64');
        bytes += file.length;
        fs.writeFileSync(path.join(OUT, fileOf(id, sex)), file);
      }
    }),
  );
  const line = (id) =>
    `  '${id}': { hombre: require('../../assets/exercises/${fileOf(id, 'hombre')}'), mujer: require('../../assets/exercises/${fileOf(id, 'mujer')}') },`;
  // Una sin imagen dejaría la app sin abrir.
  const drawn = all.filter((id) => ['hombre', 'mujer'].every((sex) => fs.existsSync(path.join(OUT, fileOf(id, sex)))));
  fs.writeFileSync(
    LIST,
    `// Lo escribe \`scripts/exercise-pictures/make.mjs\`: no se edita a mano.
// La figura pequeña de cada ejercicio, una por cuerpo.
import type { Sex } from '@/domain/profile';

export const EXERCISE_PICTURES: Record<string, Record<Sex, number>> = {
${drawn.map(line).join('\n')}
};
`,
  );
  console.log(`${total} figuras, ${Math.round(bytes / 1024)} KB`);
} finally {
  fs.rmSync(PAGE, { force: true });
  await Promise.all(browsers.map((b) => b.close()));
}
