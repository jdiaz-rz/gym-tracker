// El número de la app. Vive en `app.json` y sube con cada APK: 1.0.0 → 1.0.1. Un cambio grande (1.1.0) se escribe a mano ahí.
const LINE = /("version":\s*")(\d+)\.(\d+)\.(\d+)(")/;

/** `app.json` con el número siguiente. Cambia solo esa línea. */
function withNextVersion(text) {
  const found = LINE.exec(text);
  if (!found) throw new Error('app.json no tiene un número de versión como 1.0.0');
  const [, before, major, minor, patch, after] = found;
  const version = `${major}.${minor}.${Number(patch) + 1}`;
  return { version, text: text.replace(LINE, `${before}${version}${after}`) };
}

/** El número entero que compara Android para no dejar instalar uno más viejo encima: 1.2.3 → 10203. */
function versionCode(version) {
  const [major, minor, patch] = version.split('.').map(Number);
  if (![major, minor, patch].every(Number.isInteger) || minor > 99 || patch > 99)
    throw new Error(`Número de versión sin espacio para crecer: ${version}. Sube el de la izquierda en app.json`);
  return major * 10000 + minor * 100 + patch;
}

module.exports = { withNextVersion, versionCode };
