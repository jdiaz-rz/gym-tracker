// Arma el APK para instalar en el celular, en este PC y sin subir nada: `npm run apk`.
// La llave de la firma vive fuera del repositorio y su contraseña en `.env`; sin esa llave no se puede actualizar
// una app ya instalada.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const { withNextVersion } = require('./version');

const root = path.join(__dirname, '..');
process.loadEnvFile(path.join(root, '.env'));
const { GYM_KEYSTORE_FILE, GYM_KEYSTORE_PASSWORD, GYM_KEY_ALIAS } = process.env;
if (!GYM_KEYSTORE_PASSWORD || !fs.existsSync(GYM_KEYSTORE_FILE ?? ''))
  throw new Error('Falta la llave de la firma: revisa GYM_KEYSTORE_* en .env');

const run = (command, cwd, env = {}) =>
  execFileSync(command, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, NODE_ENV: 'production', ...env },
  });

// Cada APK lleva su número. Si algo falla antes de terminar, `app.json` queda como estaba.
const settings = path.join(root, 'app.json');
const current = fs.readFileSync(settings, 'utf8');
const next = withNextVersion(current);
for (const lang of ['es', 'en'])
  if (!fs.readFileSync(path.join(root, `src/i18n/${lang}/news.ts`), 'utf8').includes(`'${next.version}': [`))
    throw new Error(`Falta decir qué trae la ${next.version} en src/i18n/${lang}/news.ts («Qué hay de nuevo»)`);
fs.writeFileSync(settings, next.text);
process.on('exit', (code) => {
  if (code !== 0) fs.writeFileSync(settings, current);
});
console.log(`Fortka ${next.version}`);

// Crea o actualiza android/ desde app.json. De paso cambia los comandos de package.json: se dejan como estaban.
const manifest = path.join(root, 'package.json');
const before = fs.readFileSync(manifest);
try {
  run('npx expo prebuild --platform android --no-install', root);
} finally {
  fs.writeFileSync(manifest, before);
}

const signing = 'ORG_GRADLE_PROJECT_android.injected.signing';
run(
  '.\\gradlew.bat assembleRelease -I ../scripts/short-paths.init.gradle -PreactNativeArchitectures=arm64-v8a --console=plain',
  path.join(root, 'android'),
  {
    ANDROID_HOME: process.env.ANDROID_HOME || path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
    [`${signing}.store.file`]: GYM_KEYSTORE_FILE,
    [`${signing}.store.password`]: GYM_KEYSTORE_PASSWORD,
    [`${signing}.key.alias`]: GYM_KEY_ALIAS,
    [`${signing}.key.password`]: GYM_KEYSTORE_PASSWORD,
  },
);

// Sin la vista del 3D con su nombre y su código, la app se cierra al abrir una máquina (ver plugins/keep-expo-gl.js).
const outputs = path.join(root, 'android/app/build/outputs');
const mapping = fs.readFileSync(path.join(outputs, 'mapping/release/mapping.txt'), 'utf8');
for (const name of ['GLView', 'GLContext'])
  if (!mapping.includes(`\nexpo.modules.gl.${name} -> expo.modules.gl.${name}:`))
    throw new Error(`El APK quedó sin la pieza ${name} del 3D: revisa plugins/keep-expo-gl.js`);

const out = path.join(root, 'apk', `fortka-${next.version}.apk`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.copyFileSync(path.join(outputs, 'apk/release/app-release.apk'), out);
console.log(`\nListo: ${out} (${(fs.statSync(out).size / 1048576).toFixed(0)} MB)`);
